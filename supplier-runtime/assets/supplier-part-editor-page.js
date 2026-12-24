'use strict';

(() => {
  const app = document.querySelector('#supplier-part-editor-app');
  if (!app) return;

  const params = new URLSearchParams(location.search);
  const mode = params.get('mode') === 'edit' ? 'edit' : 'add';
  const requestedId = Number(params.get('id'));
  const iconPaths = {
    filter: '<path d="M3 4h18l-7 9v6l-4 2v-8Z"/>',
    box: '<path d="M3 7.5 12 3l9 4.5v9L12 21l-9-4.5zM3 7.5 12 12l9-4.5M12 12v9"/>',
    arrowRight: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    upload: '<path d="M12 16V4M7 9l5-5 5 5M4 20h16"/>',
    search: '<circle cx="10.8" cy="10.8" r="6.8"/><path d="m16 16 4.3 4.3"/>',
    chevron: '<path d="m15 5-7 7 7 7"/>',
    edit: '<path d="M4 20h4l10.5-10.5a2.1 2.1 0 0 0-4-4L4 16v4zM13.5 6.5l4 4"/>',
    tag: '<path d="M20 13.5 13.5 20 4 10.5V4h6.5L20 13.5Z"/><circle cx="8" cy="8" r="1"/>',
    car: '<path d="m5 17 1.5-6h11L19 17M4 17h16v3H4zM7 20v1M17 20v1M7.5 14h.01M16.5 14h.01"/><path d="M8 11 9.5 7h5L16 11"/>',
    shield: '<path d="M12 3 20 6v5c0 5-3.2 8.3-8 10-4.8-1.7-8-5-8-10V6l8-3Z"/><path d="m8.5 12 2.2 2.2 4.8-4.8"/>',
    check: '<path d="m5 12 4.2 4.2L19 6.5"/>',
    alert: '<path d="M12 4 21 20H3L12 4Z"/><path d="M12 9v4M12 17h.01"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    bell: '<path d="M6 16v-5a6 6 0 0 1 12 0v5l1.5 2h-15zM10 20.5a2 2 0 0 0 4 0"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 10v6M12 7h.01"/>'
  };
  const ico = (name, size = 20, className = '') => `<svg class="supplier-catalog-icon ${className}" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${iconPaths[name] || ''}</svg>`;

  const header = () => `<header class="merchant-editor-header merchant-surface-header supplier-editor-merchant-header"><button class="merchant-editor-header__back merchant-surface-header__back" type="button" data-action="back" aria-label="العودة إلى الكتالوج">${ico('arrowRight', 21)}</button><div class="merchant-surface-header__brand" aria-label="Spary">${typeof LOCKUP === 'string' ? LOCKUP : '<span class="supplier-surface-header__brand--word">Spary</span>'}</div><div class="merchant-surface-header__actions">${SparyBell.button('supplier',ico('bell', 19),'surface-top-action surface-top-action--notification')}</div></header>`;

  const sections = {details:'التفاصيل',fitment:'التوافق',media:'الوسائط',pricing:'السعر'};
  const state = params.get('state');
  const escape = value => String(value ?? '').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
  const years = value => escape(value).replace(/\d{4}(?:[–-]\d{4})?(?:،\s*\d{4}(?:[–-]\d{4})?)*/g,'<bdi dir="ltr">$&</bdi>');
  const latinDigits = text => String(text).replace(/[٠-٩۰-۹]/g,d=>d.charCodeAt(0)&15);
  const code = value => value ? `<bdi dir="ltr">${escape(value)}</bdi>` : '';
  const offline = () => state === 'offline' || !navigator.onLine;
  const empty = () => ({
    name:'', reference:'', title:'', manual:false, variant:'', oem:'', supplierCode:'', sellerCode:'',
    brand:'', origin:'', manufacturer:'', description:'', condition:'new', originality:'commercial',
    mk:'', md:'', years:'', universal:false, photos:[], video:'', warranty:'', min:'', basePrice:'', special:false
  });
  const fromOffers = mode==='add' && params.get('from')==='supplier-offers';
  const returnTab = fromOffers && params.getAll('tab').length===1 && ['tiers','pricing','bonus'].includes(params.get('tab'))
    ? params.get('tab') : 'catalog';
  let record, draft, query='', category='', tab='details', destination=returnTab;
  let manualOnly=false, choosing=false, pending=null, initial, failure='', leaving='', busy=false;
  let detached=false, exiting=false, offset=0, error='';
  let reviewDrops=null;
  const existing = () => !detached && !!(record?.sourceId || record?.id && record.status!=='draft');
  const hidden = () => existing() && draft.originalStatus==='hidden';
  const title = () => draft.title || listingIdentity.byId(draft.name)?.name;
  const snapshot = () => JSON.stringify([draft, !draft.name ? [query,category,manualOnly] : null]);
  const changed = () => initial !== snapshot();

  function start() {
    if (['permission','unauthorized'].includes(state)) failure='إدارة القطع متاحة للمورّد المقبول فقط.';
    else if (state==='error') failure='تعذّر فتح بيانات القطعة. أعد المحاولة.';
    else if (mode==='edit') {
      try {
        record = requestedId && supplierListings.read(requestedId);
        if (!record) failure='لم نجد القطعة المطلوبة. ارجع إلى الكتالوج واخترها مجددًا.';
      } catch (reason) { failure=reason.message; }
    }
    draft = {...empty(), ...record?.draft};
    if (record?.status==='draft' && ['tiers','pricing','bonus'].includes(draft.afterPublish)) destination=draft.afterPublish;
    delete draft.afterPublish;
    query=record?.query || '';
    category=record?.category || '';
    manualOnly=!!record?.manualOnly;
    if (Object.hasOwn(sections,record?.tab)) tab=record.tab;
    listingFitment.summary(draft);
    if (draft.name) listingDetails.init(draft);
    initial=snapshot();
    render();
  }

  const labelOf = v => [
    code(v.oem || v.sellerCode), v.brand && `<bdi>${escape(v.brand)}</bdi>`, escape(v.variant)
  ].filter(Boolean).join(' · ');
  const meta = v => v.manual ? 'الاسم فقط · بلا رقم أو سيارة' :
    [labelOf(v),years(listingIdentity.vehicle(v))].filter(Boolean).join(' · ');
  const button = (action,text,primary=false) => `<button type="button" class="merchant-editor-${primary?'primary':'secondary'}" data-action="${action}">${text}</button>`;
  function results() {
    const {refs,named,near}=listingIdentity.search(query,category,manualOnly);
    const group = (label,items) => !items.length ? '' : `<section class="listing-group"><h3>${label}</h3>
      ${items.map(v=>`<button type="button" class="listing-option${v.key===draft.reference?' is-current':''}" data-action="select"
          data-key="${escape(v.key)}" data-oem="${escape(v.oem)}" data-value="${escape(v.name.id)}">
        <span class="listing-option-icon">${ico(v.manual?'tag':'box',18)}</span>
        <span><b>${escape(v.name.name)}</b><small>${meta(v)}</small></span>${ico(v.key===draft.reference?'check':'chevron',16)}</button>`).join('')}</section>`;
    const byNumber=partSearch.isCode(query);
    const catalog=group('من كتالوج Spary',refs);
    const manual=group(manualOnly?'الأسماء المعتمدة':'إدخال يدوي بالاسم فقط',manualOnly || query.trim() ? named : []);
    const hint=byNumber && refs.length>1 ? 'لهذا الرقم أكثر من نسخة. راجع الفروق واختَر النسخة المطابقة.' :
      catalog || manual ? '' : category ? 'لا توجد مطابقة في هذه الفئة. جرّب كل الفئات.' :
      byNumber ? 'لم نجد الرقم. ابحث بالاسم المعتمد وتابع يدويًا، فالرقم اختياري.' :
      'لم نجد اسمًا معتمدًا. جرّب تسمية أخرى أو احفظ البحث كمسودة.';
    return (hint?`<p class="listing-hint" role="status">${hint}</p>`:'') +
      (manualOnly ? manual+catalog : catalog+manual) + group('أسماء قريبة',near);
  }
  function search() {
    return `<section class="merchant-editor-card listing-search">
      <div class="listing-search-head"><h2>اختَر القطعة</h2>${draft.name ? button('cancel-choice','رجوع') : ''}</div>
      <div class="listing-switch">${[['catalog','من الكتالوج'],['manual','إدخال يدوي']].map(([mode,label])=>
        `<button type="button" data-action="${mode}" aria-pressed="${manualOnly===(mode==='manual')}">${label}</button>`).join('')}</div>
      ${partSearch.field('supplier-editor-name-search',query,ico('search',18),'merchant-editor-name-search')}
      <label class="listing-category">${ico('filter',16)}
        <select id="supplier-editor-category" aria-label="تصفية حسب الفئة"><option value="">كل الفئات</option>
          ${Object.entries(listingIdentity.categories).map(([id,label])=>`<option value="${id}"${id===category?' selected':''}>${label}</option>`).join('')}
        </select></label>
      ${draft.name ? '' : `<div class="merchant-search-save">${button('save-draft','حفظ كمسودة')}<small>يمكنك استئناف البحث حتى إغلاق تبويب المعاينة.</small></div>`}
      <div id="supplier-editor-results">${results()}</div>
    </section>`;
  }
  function select(key, confirmed=false) {
    const next=listingIdentity.find(key);
    if (!next || offline()) return;
    if (draft.name && key!==draft.reference && !confirmed) {
      pending=next;
      render('.listing-review');
      return;
    }
    if (key!==draft.reference) {
      detached ||= existing();
      listingMedia.clear(draft);
      draft={...empty(),name:next.name.id,reference:key,manual:next.manual,variant:next.variant,
        oem:next.oem,brand:next.brand,mk:next.mk,md:next.md,years:next.years};
      listingDetails.init(draft);
      listingFitment.summary(draft);
      tab=draft.manual?'details':'pricing';
      offset=0;
    }
    closeSearch();
    render(tab==='pricing'?'[name=basePrice]':'.listing-summary');
  }
  function closeSearch(){
    choosing=manualOnly=false;
    pending=null;
    category=query=error='';
  }
  function compare(){
    const old=`<div><small>القطعة الحالية</small><b>${escape(title())}</b><p>${labelOf(draft)} · ${escape(listingFitment.summary(draft))}</p></div>`;
    return `<section class="merchant-editor-card listing-review" tabindex="-1">
      <h2>تغيير القطعة؟</h2>${old}
      <div><small>الاختيار الجديد</small><b>${escape(pending.name.name)}</b><p>${meta(pending)}</p></div>
      <p>${existing()?'ستبدأ صنفًا جديدًا ويبقى الأصلي بعروضه في الكتالوج.':'ستبدأ بيانات جديدة لهذا الصنف.'}
      لن ينتقل السعر${draft.basePrice?' ('+code(draft.basePrice)+' د.أ)':''} أو الحد الأدنى أو الوسائط أو التوافق أو العروض أو التفاصيل المدخلة.</p>
      ${button('confirm-choice','تأكيد تغيير القطعة',true)}${button('cancel-choice','إلغاء التغيير')}
    </section>`;
  }
  function identity() {
    return `<section class="merchant-editor-card listing-summary" tabindex="-1" aria-label="القطعة المختارة">
      <div><small>${draft.manual?'إدخال يدوي · اسم معتمد':'كتالوج Spary'} · ${escape(listingDetails.primaryLabel(draft))}</small>
      <h2>${escape(title())}</h2><p>${labelOf(draft)}</p></div>
      <button type="button" class="merchant-editor-combobox" data-action="change">تغيير</button>
      <small class="listing-source">${escape(listingFitment.summary(draft))} · ${listingMedia.hasCover(draft)?'صورة رئيسية مضافة':draft.manual?'صورة رئيسية مطلوبة':'صورك اختيارية'}</small>
    </section>`;
  }

  const field = (label,control,hint='') => `<label class="merchant-editor-field">
    <span class="merchant-editor-field__label">${label}</span>${control}${hint?`<small class="merchant-editor-field__hint">${hint}</small>`:''}</label>`;
  const input = (name,attrs='') => `<input data-field name="${name}" dir="ltr" value="${escape(draft[name])}" ${attrs}>`;
  const combo = (name,options) => `<select data-field name="${name}"><option value="">اختياري</option>
    ${[...new Set([draft[name],...options].filter(Boolean))].map(value=>`<option${value===draft[name]?' selected':''}>${escape(value)}</option>`).join('')}</select>`;
  function segment(name,label,options){
    return `<div class="merchant-editor-segment-field"><span class="merchant-editor-field__label">${label}</span>
      <div class="merchant-editor-segment" role="radiogroup" aria-label="${label}">
        ${Object.entries(options).map(([id,text])=>`<button type="button" role="radio" aria-checked="${draft[name]===id}"
          class="${draft[name]===id?'is-selected':''}" data-action="choice" data-choice="${name}" data-value="${id}">${text}</button>`).join('')}
      </div></div>`;
  }
  const grades = () => ({original:'أصلي',commercial:'تجاري',aftermarket:draft.condition==='used'?'بلدي':'نخب أول'});
  function details(){
    const components=listingDetails.render(draft,render,select);
    return `<section class="merchant-editor-card"><h2>تفاصيل القطعة</h2>
        ${draft.manual ? field('رقم القطعة',input('sellerCode','maxlength="60" placeholder="اختياري"'),'رقم تضيفه أنت ولا يغيّر مرجع الكتالوج.') : ''}
        ${components.brand}
        ${segment('condition','حالة القطعة',{new:'جديدة',used:'مستعملة'})}
        ${segment('originality','الأصالة',grades())}
        ${field('رمز المورّد',input('supplierCode','maxlength="60" placeholder="اختياري"'),'رمزك لهذا الصنف، وهو مستقل عن رقم المصنّع.')}
      </section>
      ${components.fields}
      <section class="merchant-editor-card">
        <h2>معلومات إضافية</h2>
        ${field('الشركة المصنّعة',combo('manufacturer',['Mobis','Mando','Bosch','Denso','Valeo','Mahle','NGK','Gates','HQ']))}
        ${field('بلد الصنع',combo('origin',['الأردن','كوريا','اليابان','تايوان','الصين','ألمانيا','الإمارات','تركيا','الولايات المتحدة']))}
        ${field('وصف القطعة',`<textarea data-field id="supplier-editor-description" name="description" maxlength="240" placeholder="اختياري">${escape(draft.description)}</textarea>`,'اكتب حالة القطعة وتفاصيلها دون روابط أو معلومات تواصل.')}
        <label class="se-check"><input type="checkbox" name="special" data-field${draft.special?' checked':''}>تحتاج شحنًا خاصًا دون زيادة</label>
      </section>`;
  }
  function pricing(){
    const lock=draft.priceLocked?' readonly aria-readonly="true"':'';
    const note=draft.priceLocked ? 'للتعديل، أوقف العرض أولًا أو انتظر انتهاءه. يمكنك تعديل بقية بيانات القطعة.' :
      'يمكنك إضافة شرائح السعر أو البونص مباشرة بعد النشر.';
    return `<section class="merchant-editor-card"><h2>سعر الجملة</h2>
      ${field('السعر الأساسي للقطعة (د.أ) <i>مطلوب</i>',input('basePrice','inputmode="decimal" maxlength="18" placeholder="0.000"'+lock),draft.priceLocked?'سعر مقفَل لوجود عرض ساري.':'سعر القطعة قبل تطبيق العرض.')}
      ${field('الحد الأدنى للطلب (قطع)',input('min','inputmode="numeric" maxlength="12" placeholder="بدون حد أدنى"'+lock),draft.priceLocked?'الحد الأدنى مقفَل لوجود عرض ساري.':'اتركه فارغًا إذا لم تحدّد حدًا أدنى.')}
      ${field('الكفالة',combo('warranty',['بلا كفالة','يومان','3 أيام','أسبوع','أسبوعان','15 يومًا','شهر','3 أشهر','6 أشهر','سنة']))}
      <div class="merchant-editor-helper-box">${note}</div>
    </section>`;
  }
  function media(){
    const asset=draft.originalAsset;
    const source=!draft.manual && (asset?.imageSrc || asset?.illustration) ?
      `<div class="se-reference">${catalogMedia({src:asset.imageSrc,illustration:asset.illustration},title())}<span>صورة مرجعية من الكتالوج · لا تمثل حالة قطعتك.</span></div>`:'';
    return source + listingMedia.render(draft,draft.manual,render);
  }
  const panels={details,pricing,media,fitment:()=>listingFitment.render(draft,render,()=>switchTab('media'))};
  function tabs(){
    return `<div class="merchant-editor-tabs" role="tablist" aria-label="بيانات القطعة">
      ${Object.entries(sections).map(([id,text])=>`<button type="button" role="tab" class="merchant-editor-tab${id===tab?' is-active':''}"
        data-action="tab" data-value="${id}" aria-selected="${id===tab}" aria-controls="supplier-editor-panel">${text}</button>`).join('')}</div>`;
  }
  function switchTab(next) {
    error='';
    tab=next;
    render('.merchant-editor-tab.is-active');
  }
  function summary(){
    const row=(key,value)=>`<div><dt>${key}</dt><dd>${value}</dd></div>`;
    const fit=draft.universal?'قطعة عامة':draft.fitments?.map(car=>years(listingIdentity.vehicle(car))).join(' • ') || 'لم يُحدّد';
    const images=draft.photos.length ? 'صورك قيد المراجعة ('+draft.photos.length+')' : draft.manual ? 'تحتاج صورة رئيسية' : 'بلا صور منك';
    return `<div class="merchant-preview-head"><h3>راجع بيانات القطعة</h3><span>${hidden()?'تبقى مخفية':'للتجّار'}</span></div>
      <div class="merchant-preview-item"><div><b>${escape(title())}</b><p>${labelOf(draft)}</p></div>
      <strong>${draft.basePrice?code(draft.basePrice)+' د.أ':'أضف السعر'}</strong></div>
      <dl>${row('الحد الأدنى', Number(draft.min)>0?code(draft.min)+' قطع':'بدون حد أدنى')}
        ${row('الحالة',(draft.condition==='used'?'مستعملة':'جديدة')+' · '+escape(grades()[draft.originality]))}
        ${row('التوافق',fit+(draft.condition==='used'&&!draft.universal?' · غير مؤكّد':''))}
        ${row('الوسائط',images+(draft.video?' · فيديو للمعاينة فقط':''))}
        ${row('الكفالة',escape(draft.warranty || 'غير محدّدة'))}
        ${draft.special?row('الشحن','خاص دون زيادة'):''}
        ${draft.supplierCode?row('رمزك',code(draft.supplierCode)):''}
        ${draft.pricingActive||draft.bonusActive?row('العروض','تُحفظ العروض الحالية دون تعديل'):''}</dl>`;
  }
  function footer(){
    const label=existing()?'حفظ التعديلات':'تأكيد النشر';
    const after=hidden()?'':field('بعد الحفظ',`<select name="destination">
      ${Object.entries({catalog:'العودة إلى الكتالوج',tiers:'فتح شرائح السعر للقطعة',pricing:'فتح الخصم للقطعة',bonus:'فتح البونص للقطعة'}).map(([value,text])=>
        `<option value="${value}"${value===destination?' selected':''}>${text}</option>`).join('')}</select>`);
    return `<section class="merchant-editor-card merchant-preview" id="supplier-editor-summary">${summary()}</section>
      <footer class="merchant-editor-actions merchant-save">${after}
        <p>الحفظ في تبويب المعاينة حتى إغلاقه. المسودة خاصة بك${existing()?' وتترك النسخة السابقة دون تعديل':''}.</p>
        <div class="merchant-editor-actions__buttons">${button('save-draft','حفظ كمسودة')}${button('publish',label,true)}</div>
      </footer>`;
  }

  function leavePrompt(){
    const [old]=JSON.parse(initial);
    const changedFields=Object.entries({
      'البحث أو هوية القطعة':['name','reference','oem','sellerCode','supplierCode'],
      'التوافق':['fitments','fitmentEdit','universal'],
      'الصور والفيديو':['photos','video'],
      'السعر وشروط الطلب':['basePrice','warranty','min'],
      'بيانات القطعة':['condition','originality','description','manufacturer','origin','brand','special','primaryCategory','extraCategories','specs']
    }).filter(([,keys])=>keys.some(k=>JSON.stringify(old[k])!==JSON.stringify(draft[k]))).map(([label])=>label);
    return `<section class="merchant-editor-card listing-review" tabindex="-1">
      <h2>تغييرات غير محفوظة</h2><p>عدّلت ${changedFields.join('، ') || 'البحث عن القطعة'}. المغادرة دون حفظ تُسقط التغييرات.</p>
      ${offline()?'<p>تابع التعديل بعد عودة الاتصال.</p>':button('save-draft','حفظ مسودة والعودة للكتالوج',true)}
      ${button('stay','متابعة التعديل')}${button('discard','مغادرة دون حفظ')}
    </section>`;
  }
  function content(){
    if (reviewDrops) return `<section class="merchant-editor-card listing-review" tabindex="-1">
      <h2>ينخفض الإجمالي مع زيادة الكمية</h2>
      ${reviewDrops.map(d=>`<p>عند شراء ${code(d.min-1)} قطعة يصبح الإجمالي ${code(d.before)} د.أ، وعند شراء ${code(d.min)} يصبح ${code(d.after)} د.أ.</p>`).join('')}
      ${button('approve-drops','أوافق على الانخفاض وأحفظ',true)}${button('revise-drops','مراجعة السعر')}
    </section>`;
    if (leaving) return leavePrompt();
    if (failure) return `<section class="merchant-editor-card listing-review"><h2>تعذّر فتح المحرر</h2><p>${escape(failure)}</p>
      ${state==='permission'||state==='unauthorized'?'':button('retry','إعادة المحاولة',true)}${button('back','العودة إلى الكتالوج')}</section>`;
    if (state==='loading') return '<div class="merchant-editor-card" role="status">جارٍ تحميل بيانات القطعة…</div>';
    if (pending) return compare();
    if (choosing || !draft.name) return search();
    return identity()+tabs()+`<section class="merchant-editor-tab-panel" id="supplier-editor-panel" role="tabpanel" aria-label="${sections[tab]}">
      ${panels[tab]()}</section>`+footer();
  }
  function render(focus){
    if (error && tab==='media' && listingMedia.hasCover(draft) && error.startsWith('أضف صورة')) error='';
    if (error && tab==='fitment' && listingFitment.valid(draft) && /^(اعتمد السيارة|أضف سيارة)/.test(error)) error='';
    const shell=app.querySelector('.supplier-part-editor-shell');
    const scroll=shell?.scrollTop || 0;
    offset=app.querySelector('.merchant-editor-tabs')?.scrollLeft ?? offset;
    const heading=record?.status==='draft'&&!detached?'أكمل المسودة،':existing()?'حدّث القطعة،':'أضف القطعة،';
    const note=detached?'صنف جديد. بقيت القطعة السابقة في الكتالوج.':
      record?.sourceId?'تتابع مسودة تعديل محفوظة. لن تتغيّر النسخة الأصلية حتى التأكيد.':
      existing()?'راجع بيانات القطعة. السعر والحد الأدنى يحددان أول شريحة.':
      'ابحث بالاسم أو الرقم، ثم أضف سعر الجملة وشروط الطلب.';
    const unavailable=offline();
    const alert=error?`<div class="supplier-editor-error" role="alert" tabindex="-1">${ico('alert',18)}${escape(error)}</div>`:'';
    app.innerHTML=`<div class="supplier-part-editor-shell merchant-editor-active">${header()}
      <main class="merchant-part-editor-page supplier-merchant-editor-page">
        ${failure||leaving?'':`<section class="merchant-editor-hero"><div><h2>${heading} <em>وخليها جاهزة.</em></h2><p>${note}</p></div>
          <span class="merchant-editor-hero-mark">${ico(existing()?'edit':'plus',22)}</span></section>`}
        ${unavailable?'<div class="merchant-editor-feedback merchant-editor-feedback--offline" role="status">أنت دون اتصال. البيانات للقراءة فقط حتى عودة الشبكة.</div>':''}
        ${record?.videoExpired && !detached && !draft.video?'<p class="merchant-editor-feedback">انتهت معاينة الفيديو. اختَره مجددًا إن رغبت.</p>':''}
        ${alert}<form id="supplier-product-form" class="merchant-editor-form" novalidate>${content()}</form>
      </main></div>`;
    if (unavailable && !leaving && !failure) {
      app.querySelectorAll('form button:not([data-action=tab]),form input,form textarea,form select').forEach(el=>el.disabled=true);
    }
    const strip=app.querySelector('.merchant-editor-tabs');
    if (strip) strip.scrollLeft=offset;
    app.querySelector('.supplier-part-editor-shell').scrollTop=scroll;
    if (typeof focus==='string') {
      const target=app.querySelector(focus);
      if (target) {
        target.focus({preventScroll:true});
        target.scrollIntoView({block:focus==='.merchant-editor-tab.is-active'?'start':'center',inline:'nearest'});
      }
    }
  }
  function reject(message,section=tab) {
    error=message;
    tab=section;
    leaving='';
    render('.supplier-editor-error');
  }
  function validate(){
    if (!draft.name || !listingIdentity.byId(draft.name)) return ['اختر اسمًا معتمدًا من القائمة.','details'];
    const contact=/(?:https?:\/\/|www\.|@|(?:\+?\d[\s().-]*){7,}|واتس|تلغرام|تليجرام|تواصل معي|للتواصل|\b[\w-]+\.(?:com|net|org|me)\b)/i;
    if ([draft.description,draft.brand].some(value=>contact.test(partSearch.normalize(value)))) {
      return ['احذف معلومات التواصل من وصف القطعة أو الماركة قبل النشر.','details'];
    }
    if ([draft.sellerCode,draft.supplierCode].some(value=>/[^\p{L}\d\s./_-]/u.test(latinDigits(value)) ||
      /www\.|واتس|تواصل|https?:|[.](?:com|net|org|me)\b/i.test(value))) {
      return ['اكتب رقم القطعة ورمز المورّد دون روابط أو معلومات تواصل.','details'];
    }
    if (!listingFitment.valid(draft)) return [draft.fitmentEdit?'اعتمد السيارة أو ألغِ تعديلها قبل النشر.':'أضف سيارة وسنواتها أو اختر قطعة عامة.','fitment'];
    if (draft.manual && !listingMedia.hasCover(draft)) return ['أضف صورة رئيسية للقطعة المدخلة يدويًا.','media'];
    if (!/^(?:\d+\.?\d{0,3}|\.\d{1,3})$/.test(draft.basePrice) || !(Number(draft.basePrice)>0)) return ['أدخل سعرًا موجبًا بثلاث منازل عشرية كحد أقصى.','pricing'];
    if (draft.min && !/^\d+$/.test(draft.min)) return ['أدخل الحد الأدنى بعدد صحيح من القطع أو اتركه فارغًا.','pricing'];
    return null;
  }
  function leave(where) {
    if (!failure && !leaving && changed()) {
      leaving=where;
      error='';
      render('.listing-review');
      return;
    }
    exiting=true;
    if (fromOffers && returnTab!=='catalog') location.replace(SparyRoleContext.link('../SUP-06-supplier-offers/index.html?tab='+returnTab+(params.get('scenario')==='active'?'&scenario=active':'')));
    else if (params.get('from')==='catalog' && history.length>1) history.back();
    else location.replace(SparyRoleContext.link('./index.html?from=editor'+(state==='offline'?'&state=offline':'')));
  }
  async function save(publish,confirmedDrop=false) {
    if (busy || exiting || failure) return;
    if (offline()) return reject('عُد إلى الاتصال قبل الحفظ.');
    const problem=publish && validate();
    if (problem) return reject(...problem);
    busy=true;
    app.inert=true;
    app.setAttribute('aria-busy','true');
    const id=detached?0:record?.id || 0;
    const status=publish?(hidden()?'hidden':'published'):'draft';
    try {
      const saved=await supplierListings.saveEditor({id,draft,status,tab,query,category,manualOnly,confirmedDrop,destination});
      if (!saved?.id || saved.status!==status) throw Error('تعذّر تأكيد الحفظ. راجع سجل القطعة في الكتالوج.');
      exiting=true;
      if (status==='published' && destination!=='catalog') {
        location.replace(supplierListings.offerUrl(saved.id,destination));
      } else supplierListings.finish(saved.id);
    } catch (reason) {
      busy=exiting=false;
      app.inert=false;
      app.removeAttribute('aria-busy');
      if (reason.drops) {
        reviewDrops=reason.drops;
        return render('.listing-review');
      }
      reject(reason.message || 'تعذّر الحفظ. أعد المحاولة.');
    }
  }

  function update(event) {
    const el=event.target;
    if (busy || offline() || el.readOnly) return;
    if (error) {
      error='';
      app.querySelector('.supplier-editor-error')?.remove();
    }
    if (el.matches('[data-part-search],#supplier-editor-category')) {
      if (el.id==='supplier-editor-category') category=el.value;
      else query=el.value;
      app.querySelector('#supplier-editor-results').innerHTML=results();
    } else if (el.name==='destination') destination=el.value;
    else if (el.matches('[data-field]')) {
      let value=el.type==='checkbox'?el.checked:el.value;
      if (['min','basePrice'].includes(el.name)) {
        value=latinDigits(value).replace(/[٫,]/g,'.').trim();
        if (el.value!==value) el.value=value;
      }
      draft[el.name]=value;
      app.querySelector('#supplier-editor-summary').innerHTML=summary();
    }
  }
  app.addEventListener('input',update);
  app.addEventListener('submit',event=>event.preventDefault());
  app.addEventListener('keydown',event=>{
    if (event.key!=='Enter' || !event.target.matches('[data-part-search]') || event.isComposing) return;
    event.preventDefault();
    const {refs,direct}=listingIdentity.search(query,category,manualOnly);
    if (direct && refs.length<=1 && (manualOnly || !direct.manual || !refs.length)) select(direct.key);
    else app.querySelector('#supplier-editor-results')?.scrollIntoView({block:'nearest'});
  });
  app.addEventListener('click',event=>{
    const el=event.target.closest('[data-action]');
    if (!el || busy || exiting) return;
    const {action,value,key,choice}=el.dataset;
    switch(action){
      case 'back': if (reviewDrops) { reviewDrops=null; return switchTab('pricing'); }
        return leave(action);
      case 'discard': return leave(leaving);
      case 'stay':
        leaving='';
        return render('.merchant-editor-tab.is-active, [data-part-search]');
      case 'retry': {
        const url=new URL(location.href);
        url.searchParams.delete('state');
        return location.replace(url);
      }
      case 'change': choosing=true; error=''; return render('[data-part-search]');
      case 'catalog':
      case 'manual': manualOnly=action==='manual'; return render('[data-part-search]');
      case 'select': return select(key);
      case 'confirm-choice': return select(pending.key,true);
      case 'cancel-choice': closeSearch(); return render('[data-action=change]');
      case 'tab': return switchTab(value);
      case 'choice':
        draft[choice]=value;
        error='';
        return render(`[data-choice="${choice}"][data-value="${value}"]`);
      case 'approve-drops': if (reviewDrops) { reviewDrops=null; return save(true,true); } return;
      case 'revise-drops': reviewDrops=null; return switchTab('pricing');
      case 'save-draft': return save(false);
      case 'publish': return save(true);
    }
  });
  for (const signal of ['online','offline']) window.addEventListener(signal,()=>{
    if (!busy) render('.merchant-editor-feedback');
  });
  window.addEventListener('pageshow',event=>{
    if (event.persisted && exiting) location.reload();
  });
  window.addEventListener('beforeunload',event=>{
    if (exiting || !initial || !changed()) return;
    event.preventDefault();
    event.returnValue=true;
  });
  start();
})();
