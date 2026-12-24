'use strict';

// Listing-specific values stay on the draft. The public brand and category lists are read-only.
window.listingDetails = (() => {
  const esc = value => String(value ?? '').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
  const normalize = value => partSearch.normalize(value).replace(/[\s‐‑–-]/g,'');
  const aliases = {
    'Hyundai Mobis':['هيونداي موبيس','موبيس','Mobis'],Toyota:['تويوتا','تيوتا'],Hyundai:['هيونداي','هونداي'],
    Sangsin:['سانغسين','سانج سين'],'Hi-Q':['هاي كيو'],Kia:['كيا'],Depo:['ديبو'],Mando:['ماندو'],Koyorad:['كويو راد'],
    TYG:['تي واي جي'],KYB:['كي واي بي'],'Liqui Moly':['ليكوي مولي'],Lubtrol:['لوبترول'],DashPro:['داش برو'],
    'Bamboo Seat':['بامبو سيت'],Bosch:['بوش'],MANN:['مان','مان فلتر','MANN-FILTER'],DENSO:['دينسو','دنسو'],
    SKF:['إس كي إف','اس كي اف'],TYC:['تي واي سي'],Brembo:['بريمبو','برمبو'],Valeo:['فاليو'],Mahle:['ماهلي'],NGK:['ان جي كي']
  };
  const brands = Object.entries(aliases).map(([name,alt])=>({id:normalize(name),name,alt,terms:[name,...alt].map(normalize)}));
  const match = text=>brands.find(brand=>brand.terms.includes(normalize(text)));
  const categories = listingIdentity.categories;
  const vehicleSide = ['side','الجهة',['يمين','يسار']];
  const axle = ['axle','المحور',['أمامي','خلفي']];
  const diameter = ['diameter','القطر بالملليمتر'];
  const templates = {
    filter:[diameter],air:[diameter],handle:[vehicleSide,['equipment','تجهيز المقبض',['دخول ذكي','دون دخول ذكي']]],
    headlight:[vehicleSide,['lamp','نوع الإضاءة',['هالوجين','LED','زينون']]],
    mirror:[vehicleSide,['adjust','الضبط',['يدوي','كهربائي']]],
    pads:[axle],pads_f:[axle],pads_r:[axle],shock:[vehicleSide,axle],
    engine_oil:[['viscosity','اللزوجة',['0W-20','5W-30','5W-40','10W-40','15W-40']]],
    axle:[diameter],bumper:[['sensors','فتحات الحساسات',['مع فتحات','دون فتحات']]]
  };
  const state = new WeakMap();
  let current;
  function init(draft){
    const ref = listingIdentity.find(draft.reference);
    if (!draft.primaryCategory) draft.primaryCategory = Object.keys(categories).find(k=>categories[k]===listingIdentity.category(draft.name)) || '';
    draft.extraCategories ??= [];
    draft.specs ??= {};
    draft.brandKey ??= match(draft.brand)?.id || '';
    const fixed = {};
    if (draft.variant?.includes('الباب')) fixed.side = draft.variant.includes('الأيمن')?'يمين':'يسار';
    if (draft.variant?.includes('المحور')) fixed.axle = draft.variant.includes('الأمامي')?'أمامي':'خلفي';
    if (draft.name==='pads_f') fixed.axle='أمامي';
    if (draft.name==='pads_r') fixed.axle='خلفي';
    Object.assign(draft.specs,fixed);
    if (!state.has(draft)) state.set(draft,{brandOpen:false,query:'',more:false});
    return {ref,fixed,ui:state.get(draft)};
  }
  const primaryLabel = d => categories[d.primaryCategory] || listingIdentity.category(d.name);
  function brandOptions(draft,ui){
    const text=ui.query.trim(), q=normalize(text), exact=match(text);
    const entries = brands.filter(b=>b.terms.some(t=>t.includes(q)));
    entries.sort((a,b)=>Number(b===exact)-Number(a===exact));
    const local = text && !exact && /\p{L}/u.test(text) && !/(?:@|https?:|www\.|(?:\d[\s().-]*){7,}|\.(?:com|net|org|me)\b)/i.test(partSearch.normalize(text));
    const choices = entries.map(b=>`<button type="button" data-listing-brand="${esc(b.id)}" aria-pressed="${b.id===draft.brandKey}"><bdi>${esc(b.name)}</bdi><small>${esc(b.alt[0])}</small></button>`).join('');
    return (local ? `<button type="button" class="ld-create" data-create-brand>استخدم «<bdi>${esc(text)}</bdi>» لإعلاني</button><small>تحتاج إضافتها للقائمة العامة إلى موافقة الإدارة.</small>` : '') +
      (choices || local ? choices : '<p>اكتب اسم ماركة دون معلومات تواصل.</p>') +
      '<button type="button" data-clear-brand>بدون تحديد</button>';
  }
  function brandField(draft,ref,ui){
    const note = draft.brandLocal ? 'ماركة تخص إعلانك. اعتمادها في القائمة العامة ينتظر المراجعة.' :
      ref?.brand && draft.brand!==ref.brand ? 'ماركة الإعلان من اختيارك. ماركة المرجع '+esc(ref.brand)+'.' :
      draft.brand ? 'ماركة القطعة مستقلة عن ماركة السيارة.' : '';
    return `<div class="ld-brand" data-listing-details>
      <span id="listing-brand-label" class="merchant-editor-field__label">ماركة القطعة</span>
      <button type="button" id="merchant-editor-brand" aria-labelledby="listing-brand-label merchant-editor-brand" aria-expanded="${ui.brandOpen}" class="ld-button">
        <bdi>${esc(draft.brand || 'اختَر الماركة')}</bdi><span aria-hidden="true">⌄</span></button>
      ${ui.brandOpen ? `<div class="ld-chooser"><input type="search" id="listing-brand-search" autocomplete="off" dir="auto" aria-label="البحث عن ماركة القطعة" maxlength="72" placeholder="ابحث بالعربي أو الإنجليزي" value="${esc(ui.query)}"><div id="listing-brand-options">${brandOptions(draft,ui)}</div></div>` : ''}
      ${note?'<small>'+note+'</small>':''}</div>`;
  }
  function field(draft,field,fixed){
    const [id,label,values] = field, value = draft.specs[id] || '';
    if (fixed[id]) return `<div class="ld-fixed"><span>${label}</span><b>${esc(value)}</b><small>يتبع النسخة المختارة</small></div>`;
    return `<label>${label}${values ? `<select data-listing-spec="${id}"><option value="">غير محدد</option>${values.map(v=>`<option${v===value?' selected':''}>${esc(v)}</option>`).join('')}</select>` :
      `<input type="number" min="0" step="any" inputmode="decimal" placeholder="اختياري" dir="ltr" data-listing-spec="${id}" value="${esc(value)}">`}</label>`;
  }
  function fields(draft,ui,fixed){
    const options = Object.entries(categories);
    const additional=options.filter(([id])=>id!==draft.primaryCategory);
    const specs=templates[draft.name] || [];
    const summary=draft.extraCategories.map(id=>categories[id]).filter(Boolean).join('، ');
    return `<section data-listing-details class="merchant-editor-card ld-settings">
      <h2>تصنيف الإعلان</h2>
      <label>الفئة الرئيسية<select id="listing-primary-category">
      ${draft.primaryCategory?'':'<option value="">اختَر الفئة</option>'}
      ${options.map(([id,label])=>`<option value="${id}"${id===draft.primaryCategory?' selected':''}>${label}</option>`).join('')}</select></label>
      <small>تغيير الفئات يخص هذا الإعلان فقط.</small>
      <details class="ld-extra"${ui.more?' open':''}><summary>فئات إضافية</summary>
        <div>${additional.map(([id,label])=>`<label><input type="checkbox" data-extra-category="${id}"${draft.extraCategories.includes(id)?' checked':''}>${label}</label>`).join('')}</div>
      </details>
      ${summary?'<small>الفئات الإضافية · '+esc(summary)+'</small>':''}
      ${specs.length?`<div class="ld-specs"><h3>مواصفات القطعة <small>اختيارية</small></h3>${specs.map(f=>field(draft,f,fixed)).join('')}</div>`:''}
    </section>`;
  }
  function render(draft,rerender,chooseReference){
    const {ref,ui,fixed}=init(draft);
    current={draft,rerender,chooseReference,ui,ref};
    return {brand:brandField(draft,ref,ui),fields:fields(draft,ui,fixed)};
  }
  function refresh(selector){
    current.rerender();
    const target=document.querySelector(selector);
    if (!target) return;
    target.focus({preventScroll:true});
    target.scrollIntoView({block:'nearest',behavior:'instant'});
  }
  function selectBrand(brand,local=false){
    const {draft,ref,chooseReference,ui}=current;
    ui.brandOpen=false;
    ui.query='';
    if (ref && !draft.manual && brand!==draft.brand) {
      const matches = listingIdentity.versions.filter(item=>item.oem===ref.oem&&item.name.id===ref.name.id&&item.brand===brand&&item.variant===ref.variant&&item.key!==draft.reference);
      if(matches.length===1){ chooseReference(matches[0].key); return; }
    }
    draft.brand=brand;
    draft.brandKey=match(brand)?.id || '';
    draft.brandLocal=local;
    refresh('#merchant-editor-brand');
  }
  document.addEventListener('click',event=>{
    const btn=event.target.closest('[data-listing-details] button');
    if (!btn || !current) return;
    const {ui}=current;
    if(btn.id==='merchant-editor-brand'){
      ui.brandOpen=!ui.brandOpen;
      ui.query='';
      refresh(ui.brandOpen?'#listing-brand-search':'#merchant-editor-brand');
    } else if (btn.hasAttribute('data-create-brand')) selectBrand(ui.query.trim(),true);
    else if (btn.hasAttribute('data-clear-brand')) selectBrand('');
    else if (btn.dataset.listingBrand) selectBrand(brands.find(b=>b.id===btn.dataset.listingBrand).name);
  });
  document.addEventListener('keydown',event=>{
    if (!current || !event.target.closest('.ld-brand[data-listing-details]')) return;
    const {ui}=current;
    if(event.key==='Escape'&&ui.brandOpen){ event.preventDefault(); ui.brandOpen=false; refresh('#merchant-editor-brand'); }
    if(event.key==='Enter'&&event.target.id==='listing-brand-search'){
      event.preventDefault();
      const exact=match(ui.query);
      if(exact) selectBrand(exact.name);
    }
  });
  document.addEventListener('input',event=>{
    const field=event.target;
    if(!current || !field.closest('[data-listing-details]')) return;
    const {ui,draft}=current;
    if(field.id==='listing-brand-search'){
      ui.query=field.value;
      document.getElementById('listing-brand-options').innerHTML=brandOptions(draft,ui);
    }
    if(field.dataset.listingSpec) draft.specs[field.dataset.listingSpec]=field.value;
  });
  document.addEventListener('toggle',event=>{
    if(current && event.target.matches('[data-listing-details] .ld-extra') && event.target.isConnected) current.ui.more=event.target.open;
  },true);
  document.addEventListener('change',event=>{
    const field=event.target;
    if(!current || !field.closest('[data-listing-details]')) return;
    const {draft,ui}=current;
    if(field.id==='listing-primary-category'){
      draft.primaryCategory=field.value;
      draft.extraCategories=draft.extraCategories.filter(id=>id!==field.value);
      refresh('#listing-primary-category');
    } else if(field.dataset.extraCategory){
      ui.more=true;
      const id=field.dataset.extraCategory;
      draft.extraCategories=field.checked?[...new Set([...draft.extraCategories,id])]:draft.extraCategories.filter(k=>k!==id);
      refresh('[data-extra-category="'+id+'"]');
    }
  });
  return {render,primaryLabel,init,match};
})();
