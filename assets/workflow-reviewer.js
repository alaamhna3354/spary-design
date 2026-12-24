'use strict';

(() => {
  const origin = location.protocol==='file:' ? 'null' : location.origin;
  const send = message => parent.postMessage(message,origin==='null'?'*':origin);
  const catalog = window.SparyPageCatalog;
  const lookup = id => catalog.find(page=>page.id===id);
  const names = {
    'SH-01':'الرئيسية','SH-03':'الشروط والخصوصية','SH-05':'حسابي','SH-07':'الإشعارات',
    'CUS-03':'تفاصيل القطعة','CUS-06':'إتمام الطلب','CUS-08':'البديل أو الإلغاء','CUS-10':'إرجاع قطعة',
    'CUS-12':'الخدمات','MER-02':'متجري','MER-03':'واجهة المتجر','MER-11':'سوق المورّدين',
    'MER-12':'طلبات التوريد','MER-13':'متجر المورّد','MER-14':'قطعة المورّد',
    'SUP-02':'مساحة المورّد','SUP-06':'أسعار المورّد وعروضه','PRO-02':'مساحة مزوّد الخدمة',
    'SYS-01':'صلاحيات الوصول','ADM-05':'إدارة الطلبات'
  };
  const label = id => names[id] || lookup(id)?.title;
  const surface = () => {
    const id = S.page==='home' ? S.store && S.mode==='store' ? 'MER-02' : 'SH-01' :
      S.page==='role-denied' ? 'SYS-01' : reviewCatalogEntry(pageOwnerPaths[S.page])?.id;
    const english = id==='SH-05' && $('#dock').dir==='ltr';
    return {type:'spary:surface',id,english};
  };
  const bell = () => $('.spary-bell-dialog[open] iframe,.auth-legal-review[open] iframe');
  function localSurface() {
    if (framePreview) {
      if (parent!==window) send(surface());
    } else if (!activePagePreview) display(surface());
  }
  addEventListener('message',event=>{
    if(event.origin!==origin)return;
    if(!framePreview && activePagePreview && location.protocol==='file:' &&
       event.source===$('#page-preview-frame').contentWindow && event.data?.type==='spary:signed-in'){
      const {persona,scope}=event.data;
      if(typeof scope==='string' && roleSession.login(persona,scope))syncActor();
      return;
    }
    if(event.data?.type!=='spary:surface')return;
    if(bell() && event.source===bell().contentWindow) {
      const overlay={...event.data,overlay:true};
      if(framePreview)send(overlay);
      else display(overlay);
    } else if(!framePreview && activePagePreview && event.source===$('#page-preview-frame').contentWindow) {
      display(event.data);
    }
  });
  new MutationObserver(changes=>{
    if(changes.some(change=>Array.from(change.removedNodes).some(node=>node.matches?.('.spary-bell-dialog,.auth-legal-review'))))
      localSurface();
  }).observe(document.body,{childList:true});
  document.addEventListener('spary:surface',localSurface);
  if(framePreview){
    // G04 uses the catalog's one-shot lookup failure, not a catalog load error.
    // Keep the local example in the form so Retry uses the ordinary search.
    if(S.page==='products' && previewParams.get('from')==='root-review' && vinSourceUnavailable){
      S.productsSearchTab='vin';
      productsSearchSheet();
      $('#vin-form [data-action="vin-demo"]').click();
      $('#vin-form').requestSubmit();
    }
    if(previewScreen==='orders'){
      const target=new URL(pageOwnerPaths.orders,location.href);
      target.search=location.search;
      for(const field of ['frame','screen'])target.searchParams.delete(field);
      target.searchParams.set('embedded','1');
      target.searchParams.set('persona',resolvedPersona);
      if(!target.searchParams.has('order')&&!target.searchParams.has('example'))target.searchParams.set('view','list');
      location.replace(target.href);
    }else{
      localSurface();
      addEventListener('pageshow',localSurface);
    }
    return;
  }

  const panel=$('#review-panel'), toggle=$('#review-tools'), stage=$('.review-stage');
  const compact=matchMedia('(max-width:720px)');
  function showTools(open){
    const visible=open && compact.matches;
    panel.classList.toggle('is-open',visible);
    stage.inert=visible;
    toggle.setAttribute('aria-expanded',String(visible));
    if(visible)$('#review-close').focus({preventScroll:true});
    else if(compact.matches)toggle.focus({preventScroll:true});
  }
  toggle.onclick=()=>showTools(true);
  $('#review-close').onclick=()=>showTools(false);
  compact.addEventListener('change',()=>showTools(false));
  document.addEventListener('keydown',event=>{
    if(event.key==='Escape' && panel.classList.contains('is-open'))showTools(false);
  });
  // These shortcuts open existing surfaces. Only the user performs a purchase,
  // changes persona, submits an application, edits a part or approves a proposal.
  const flows=[
    ['G01','البحث والشراء كضيف','ابحث عن قطعة وأضفها للسلة. سجّل الدخول عند الإتمام، وراجع العنوان قبل التأكيد.','SH-01 CUS-14 CUS-03 CUS-05 SH-02 SH-03 CUS-06 CUS-07'],
    ['C01','الفئات وتصفية القطع','اختر فئة، ثم استخدم التصفية وافتح قطعة من النتائج.','SH-01 CUS-13 CUS-14 CUS-03 MER-03'],
    ['C02','قطع سيارتي','احفظ سيارتك كزبون ثم اعرض القطع المناسبة لها من الرئيسية.','SH-01 SH-08 CUS-14 CUS-03'],
    ['G02','البحث برقم الشاصي','من تبويب الشاصي جرّب مثالًا معروفًا لعرض القطع المتوافقة.','SH-01 CUS-14'],
    ['G03','الشاصي بلا نتيجة','جرّب البحث برقم غير معروف أو اعرض مثال النتائج الفارغة.','SH-01 CUS-14'],
    ['G04','تعذّر بحث الشاصي','افتح «كل القطع» لمعاينة تعذّر الاتصال في تبويب الشاسيه. أعد المحاولة بالرقم نفسه أو اختر البحث بالسيارة.','SH-01 CUS-14'],
    ['G05','تصفّح العروض','صفِّ العروض واختر قطعة ثم افتح متجرها.','SH-01 CUS-04 CUS-03 MER-03'],
    ['G06','الخدمات والتواصل','اختر خدمة ومنطقة ثم راجع وسيلة التواصل دون إرسال.','SH-01 CUS-12'],
    ['C03','الحساب والعناوين والإشعارات','كزبون افتح العناوين والجرس والشروط من حسابي، وارجع بعد كل خطوة.','SH-01 SH-05 SH-06 SH-07 SH-03 SH-08'],
    ['C04','متابعة الطلب والإرجاع','اختر طلبًا من طلباتي. تختلف خيارات البديل والإرجاع والتقييم بحسب حالته.','CUS-07 CUS-08 CUS-10 CUS-11'],
    ['M01','طلب صفة تاجر','من حساب الزبون اطلب صفة تاجر. يلزم قبولها لدخول متجري.','SH-05 MER-01 MER-02'],
    ['M02','إدارة قطع المتجر','كتاجر افتح القطع، ثم أضف قطعة أو عدّلها. اطلب اسمًا إن لم تجده.','MER-02 MER-04 MER-05 MER-06'],
    ['M03','عمليات المتجر','كتاجر راجع الطلبات والتوصيل والعروض. باقات MER-09 مؤرشفة.','MER-02 MER-07 MER-08 MER-10'],
    ['M04','شراء التاجر من المورّدين','كتاجر ابحث وقارن وصفِّ النتائج، ثم اختر المورّد والكمية وتابع سلة التوريد.','MER-02 MER-11 MER-13 MER-14 CUS-05 MER-12'],
    ['S01','طلب صفة مورّد','اطلب الصفة من حساب الزبون ثم افتح مساحة المورّد بعد القبول.','SH-05 SUP-01 SUP-02'],
    ['S02','عمليات المورّد','كمورّد راجع الكتالوج والطلبات والعروض. باقات SUP-05 مؤرشفة.','SUP-02 SUP-03 SUP-04 SUP-06'],
    ['P01','طلب صفة مزوّد خدمة','اطلب الصفة من حساب الزبون ثم افتح مساحة خدماتك بعد القبول.','SH-05 PRO-01 PRO-02'],
    ['P02','إدارة إعلان خدمة','كمزوّد خدمة أضف إعلانًا ثم افتحه من مساحتك لتعديله.','PRO-02 PRO-03'],
    ['X01','التبديل بين المساحات','اختر زبونًا عنده متجر ومورّد، وبدّل المساحة من داخل الحساب.','SH-01 MER-02 SUP-02'],
    ['A01','الإدارة · مسار غير مكتمل','المدخل ولوحة الإدارة غير مرفقين. إدارة الطلبات مثال مستقل.','ADM-01 ADM-02 ADM-05']
  ];
  const select=$('#flow-select');
  for(const [code,title] of flows)select.add(new Option(code+' · '+title,'FLOW-'+code));
  const selected=()=>flows.find(([code])=>'FLOW-'+code===select.value);
  let currentId;
  function renderGuide(){
    const flow=selected();
    $('#flow-guide').hidden=!flow;
    if(!flow)return;
    const [code,title,hint,ids]=flow;
    $('#flow-summary').textContent=title;
    $('#flow-status').textContent=hint;
    $('#flow-steps').replaceChildren(...ids.split(' ').map((id,index)=>{
      const button=document.createElement('button');
      button.type='button';
      button.dataset.flowStep=index;
      button.dataset.screen=id;
      button.disabled=!label(id);
      button.textContent=label(id)||'غير مرفق';
      if(id===currentId)button.setAttribute('aria-current','page');
      const tag=document.createElement('bdi');
      tag.textContent=id;
      button.append(tag);
      button.onclick=()=>{
        if(id==='SH-01'){
          applyReviewMode('customer',true);
          closePagePreview();
          paint();
          showTools(false);
          return;
        }
        const url=new URL(window.sparyCatalogHref(lookup(id)));
        if(id==='CUS-14' && ['G03','G04'].includes(code))url.searchParams.set('state',code==='G03'?'empty':'vin-error');
        if(id==='CUS-05' && code==='M04' && personaHas('merchant')){
          url.searchParams.set('mode','merchant');
          url.searchParams.set('role','merchant');
        }
        openPagePreview(url);
      };
      return button;
    }));
  }
  select.onchange=()=>{
    renderGuide();
    remember(history.state?.sparyPreview?.screen);
  };
  function remember(screen) {
    history.replaceState({...history.state,sparyPreview:{persona:role,scope:roleSession.namespace(),flow:select.value,screen}},'');
  }
  let syncing=false;
  function syncActor(){
    const actor=roleSession.resolve(role);
    if(actor!==role) {
      syncing=true;
      setRole(actor,true);
      syncing=false;
      if(actor==='guest'){closePagePreview();return false;}
    }
    return true;
  }
  function display(data){
    const {id,english,overlay}=data;
    if(!label(id) || !syncActor())return;
    const title=$('#review-stage-title');
    title.lang=english?'en':'ar';
    title.dir=english?'ltr':'rtl';
    title.textContent=english && id==='SH-05'?'My account':label(id);
    $('#review-stage-screen').textContent=id;
    $('#page-preview-frame').title=title.textContent;
    document.title='Spary — '+title.textContent;
    if(currentId!==id){
      currentId=id;
      for(const b of panel.querySelectorAll('[data-screen]')){
        if(b.dataset.screen===id)b.setAttribute('aria-current','page');
        else b.removeAttribute('aria-current');
      }
    }
    if(overlay || syncing)return;
    // Only restore read-only destinations. Keep order references in this history
    // entry, never in the index URL. All normal page guards still run on reload.
    const params=new URLSearchParams(data.params);
    const safe=/^(CUS-(05|06|07|08|10|11)|SH-0[678]|MER-1[1-4]|SUP-0[246])$/.test(id);
    const screen=safe && params.get('persona')===role ? {id,params:params.toString()} : null;
    remember(screen);
  }
  document.addEventListener('spary:preview-open',()=>{
    showTools(false);
    const entry=reviewCatalogEntry(activePagePreview.url);
    if(entry)display({id:entry.id});
  });
  document.addEventListener('spary:preview-close',localSurface);
  document.addEventListener('spary:rolechange',()=>{
    if(syncing)return;
    if(activePagePreview)closePagePreview();
    showTools(false);
    if(!compact.matches)panel.querySelector('[aria-pressed=true]')?.focus({preventScroll:true});
  });
  const prior=initialReview;
  select.value=prior?.flow||previewParams.get('flow')||'';
  if(!selected())select.value='';
  renderGuide();
  localSurface();
  const saved=prior?.screen;
  if(saved && role===prior.persona && roleSession.namespace()===prior.scope && lookup(saved.id)){
    const url=new URL(lookup(saved.id).path,location.href);
    url.search=saved.params;
    if(url.searchParams.get('persona')===role)openPagePreview(url);
  } else if(previewScreen==='orders'){
    openPagePreview(window.sparyCatalogHref(lookup('CUS-07')));
  }
})();
