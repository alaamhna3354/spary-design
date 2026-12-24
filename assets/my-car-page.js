/* SH-08 — My Car. Standalone customer surface; the live catalog remains the source of make/model labels. */
(function(){
  'use strict';

  const root=document.getElementById('my-car-app');
  if(!root)return;

  const query=new URLSearchParams(window.location.search);
  const requestedState=query.get('state')||'live';
  const from=query.get('from')||'';
  const persona=query.get('persona')??new URLSearchParams(location.hash.slice(1)).get('as')??'customer';
  const guest=requestedState==='guest'||!carPreference.allowed(persona);
  const sample=['default','empty','error','loading'].includes(requestedState);
  // Keep the reviewing persona when moving between handoff states.
  document.querySelectorAll('.legal-state-nav a, a[href*="SH-05-account"]').forEach(link=>{
    const target=new URL(link.href);
    if(target.pathname.includes('SH-05-account')){
      target.searchParams.set('state',guest?'guest':'logged');
      target.searchParams.set('persona',guest?'guest':persona);
    }else target.searchParams.set('persona',carPreference.allowed(persona)?persona:'guest');
    link.href=target.href;
  });
  const carEsc=value=>String(value??'').replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
  const carIcon=(name,size=20)=>typeof ic==='function'?ic(name,size):'';
  const makeName=id=>typeof makeOf==='function'?(makeOf(id)?.name||id):id;
  const modelName=(mk,id)=>typeof modelOf==='function'?(modelOf(mk,id)?.name||id):id;
  const makeRecord=id=>typeof makeOf==='function'?makeOf(id):null;
  const modelRecord=(mk,id)=>typeof modelOf==='function'?modelOf(mk,id):null;
  const validCar=carPreference.valid;
  // Illustrative UI fixtures only. Not vehicle specifications or fitment data.
  const capacityExamples = {
    hyundai:{avante:{2013:['1600','1800']}},
    toyota:{prius:{2012:['1800']}}
  };
  const capacities=car=>capacityExamples[car.mk]?.[car.md]?.[car.yr]||[];
  const engineLabel=cc=>`<bdi dir="ltr">${carEsc(cc)} cc</bdi>`;
  const writeCar=(car,kind)=>!guest&&(sample||carPreference.save(persona,car,{clearCapacity:kind==='clearEngine'}));
  const initialCar=guest?null:!sample?carPreference.read(persona):['default','error'].includes(requestedState)?carPreference.example():null;
  const ui={
    view:guest?'guest':requestedState==='error'?'error':requestedState==='loading'?'loading':validCar(initialCar)?'selected':'empty',
    car:initialCar,
    saved:guest?null:sample?initialCar:carPreference.read(persona,{includeDemo:false}),
    pending:!guest&&requestedState==='error'?{kind:'save',next:{mk:'toyota',md:'prius',yr:'2012',cc:''}}:null,
    draft:{mk:'',md:'',yr:'',cc:''},
    step:'make',
    search:'',
    saving:false,
    engineChange:null,
    message:''
  };

  function titleFor(step){return step==='make'?'اختَر الصانع':step==='model'?'اختَر الموديل':step==='year'?'اختَر سنة الصنع':'اختَر سعة المحرك';}
  function stepLabel(step){return step==='make'?'الصانع':step==='model'?'الموديل':step==='year'?'السنة':'المحرك';}
  function draftKey(step){return step==='year'?'yr':step;}
  function selectedLabel(step){
    if(step==='make')return ui.draft.mk?makeName(ui.draft.mk):'';
    if(step==='model')return ui.draft.md?modelName(ui.draft.mk,ui.draft.md):'';
    if(step==='year')return ui.draft.yr||'';
    return ui.draft.cc?`${ui.draft.cc}cc`:'';
  }
  function selectedCarName(car){return [makeName(car.mk),modelName(car.mk,car.md),car.yr].join(' ');}
  function hero(){
    const copy=ui.view==='picker'&&ui.step==='engine'&&!ui.saving?'سعة المحرك اختيارية.':ui.saving?'يُحفظ التفضيل بعد اكتمال العملية.':ui.view==='error'?'تفضيلك الحالي لم يتغيّر.':ui.view==='selected'?'استخدم سيارتك لتضييق نتائج البحث.':ui.view==='empty'?'عيّنها مرة، وخلي البحث يفهم سيارتك.':ui.view==='guest'?'احفظ سيارتك بعد تسجيل الدخول.':'نجهّز لك مساحة السيارة المفضّلة.';
    return `<header class="surface-page-hero surface-page-hero--generic my-car-page-hero">
      <div class="surface-page-top">
        <button class="surface-top-action" data-action="back" aria-label="رجوع">${carIcon('back')}</button>
      <div class="surface-page-brand surface-page-brand--page-title">${carIcon('vehicle',40)}<span>سيارتي</span></div>
        <div class="surface-page-top-actions"><span class="surface-top-action my-car-top-mark" aria-hidden="true">${carIcon('vehicle',18)}</span></div>
      </div>
      <div class="surface-page-copy"><h1>سيارتك، <em>بحث أسهل.</em></h1><p>${copy}</p></div>
      <div class="surface-page-context surface-page-context--static my-car-context"><span class="surface-page-context__icon">${carIcon('shield',18)}</span><span class="surface-page-context__copy"><small>تفضيل بحث خاص بحسابك</small><b>نستخدمه لترشيح القطع والعروض</b></span><span class="my-car-context-dot"></span></div>
    </header>`;
  }
  function steps(){
    const order=['make','model','year'];
    return `<nav class="my-car-steps" aria-label="خطوات تعيين السيارة">${order.map((step,index)=>{
      const complete=!!selectedLabel(step);
      const active=ui.step===step;
      const enabled=step==='make'||(step==='model'&&ui.draft.mk)||(step==='year'&&ui.draft.md);
      return `<button type="button" class="my-car-step ${active?'is-active':''} ${complete&&!active?'is-complete':''}" data-action="car-step" data-step="${step}" ${enabled?'':'disabled'} aria-current="${active?'step':'false'}"><span>${complete&&!active?carIcon('check',13):index+1}</span><b>${complete&&!active?carEsc(selectedLabel(step)):stepLabel(step)}</b></button>`;
    }).join('<i aria-hidden="true"></i>')}</nav>`;
  }
  function searchField(){
    const placeholder=ui.step==='make'?'ابحث عن الصانع':'ابحث عن الموديل';
    if(ui.step==='year')return '';
    return `<label class="my-car-search"><span class="sr-only">${placeholder}</span>${carIcon('search',18)}<input type="search" data-role="car-search" value="${carEsc(ui.search)}" placeholder="${placeholder}" autocomplete="off"></label>`;
  }
  function options(){
    let values=[];
    if(ui.step==='make')values=(typeof MAKES!=='undefined'?MAKES:[]).map(item=>({id:item.id,label:item.name,sub:'صانع السيارة'}));
    else if(ui.step==='model'){const mk=makeRecord(ui.draft.mk);values=(mk?.models||[]).map(item=>({id:item.id,label:item.name,sub:mk.name}));}
    else if(ui.step==='year')values=Array.from({length:19},(_,index)=>({id:String(2026-index),label:String(2026-index),sub:'سنة الصنع'}));
    const needle=norm(ui.search);
    if(needle)values=values.filter(item=>{
      const record=ui.step==='make'?makeRecord(item.id):modelRecord(ui.draft.mk,item.id);
      return carCatalogTerm(record).includes(needle)||norm(item.sub).includes(needle);
    });
    if(!values.length)return `<div class="my-car-no-results"><span>${carIcon('search',22)}</span><b>ما لقينا نتيجة مطابقة</b><small>جرّب كتابة اسم أقصر أو امسح البحث.</small></div>`;
    return `<div class="my-car-options" role="listbox" aria-label="${titleFor(ui.step)}">${values.map((item,index)=>{
      const selected=selectedLabel(ui.step)===item.label||String(ui.draft[draftKey(ui.step)]||'')===item.id;
      const brand=ui.step==='make'?makeMark(makeRecord(item.id),'my-car-brand-mark'):`<span class="my-car-option-icon">${carIcon(ui.step==='year'?'clock':'car',18)}</span>`;
      return `<button type="button" class="my-car-option ${selected?'is-selected':''}" data-action="car-option" data-value="${carEsc(item.id)}" style="--option-index:${index}" role="option" aria-selected="${selected}">${brand}<span><b>${carEsc(item.label)}</b><small>${carEsc(item.sub)}</small></span>${selected?`<i>${carIcon('check',14)}</i>`:carIcon('chev',16)}</button>`;
    }).join('')}</div>`;
  }
  function enginePicker(){
    const {car,engineChange}=ui, choices=capacities(car);
    const previous=car.cc&&!choices.includes(car.cc);
    const context=choices.length?'خيارات تجريبية غير موثّقة. حدّد السعة إن كنت تعرفها.':'لا تتوفّر سعات لهذا الموديل وهذه السنة في العيّنة.';
    const heading=`<div class="my-car-section-heading"><div>
      <span class="my-car-eyebrow">${carEsc(selectedCarName(car))}</span>
      <h2 id="picker-title">سعة المحرك</h2>
    </div><button type="button" class="my-car-close" data-action="close-picker" aria-label="إغلاق الاختيار">${carIcon('x',18)}</button></div>`;
    const option=cc=>`<button type="button" class="my-car-option ${car.cc===cc?'is-selected':''}" data-action="car-option" data-value="${cc}" aria-pressed="${car.cc===cc}">
      <span class="my-car-option-icon">${carIcon('wrench',18)}</span><b>${engineLabel(cc)}</b>${car.cc===cc?`<i>${carIcon('check',14)}</i>`:''}</button>`;
    const confirm=engineChange!==null;
    const body=confirm?`
      <p>${engineChange?`استبدال ${engineLabel(car.cc)} بالسعة ${engineLabel(engineChange)}؟`:`إزالة سعة ${engineLabel(car.cc)} فقط؟ ستبقى السيارة محفوظة.`}</p>
      <button type="button" class="primary" data-action="confirm-engine">${engineChange?'تأكيد التغيير':'تأكيد إزالة السعة'}</button>
      <button type="button" class="secondary" data-action="cancel-engine">إلغاء</button>`:`
      <p>${context}</p>
      ${previous?`<div class="my-car-existing">السعة المحفوظة ${engineLabel(car.cc)}${choices.length?' خارج خيارات العيّنة.':''}</div>`:''}
      ${choices.map(option).join('')}
      <button type="button" class="secondary" data-action="keep-engine">${car.cc?'الاحتفاظ بالسعة الحالية':'متابعة دون سعة'}</button>
      ${car.cc?'<button type="button" class="my-car-clear-engine" data-action="clear-engine">إزالة السعة فقط</button>':''}`;
    return `<section class="my-car-picker my-car-capacities" aria-labelledby="picker-title">${heading}${body}</section>`;
  }
  function picker(){
    if(ui.step==='engine')return enginePicker();
    const pickerBody=`${searchField()}<div data-role="car-results">${options()}</div>`;
    return `<section class="my-car-picker" aria-labelledby="picker-title"><div class="my-car-section-heading"><div><span class="my-car-eyebrow">تعيين السيارة</span><h2 id="picker-title">${titleFor(ui.step)}</h2><p>${ui.step==='make'?'ابدأ بالصانع، وبعدها نكمل معك خطوة خطوة.':ui.step==='model'?'اختَر الموديل المطابق لسيارتك.':ui.step==='year'?'اختَر سنة الصنع لحفظ السيارة.':'سعة المحرك اختيارية.'}</p></div><button type="button" class="my-car-close" data-action="close-picker" aria-label="إغلاق الاختيار">${carIcon('x',18)}</button></div>${steps()}${pickerBody}</section>`;
  }
  function carSummary(){
    const mk=makeRecord(ui.car.mk),md=modelRecord(ui.car.mk,ui.car.md);
    const available=capacities(ui.car).length>0;
    const capacity=ui.car.cc?engineLabel(ui.car.cc):available?'اختيارية':'لا بيانات';
    const actions=ui.confirm?`<p class="my-car-confirm">إزالة السيارة من تفضيلات البحث؟</p>
      <div class="my-car-selected-actions"><button type="button" class="primary" data-action="cancel-clear">إلغاء</button><button type="button" class="secondary" data-action="confirm-clear">تأكيد الإزالة</button></div>`
      :`<div class="my-car-selected-actions"><button type="button" class="primary" data-action="change-car">${carIcon('swap',17)}تغيير السيارة</button><button type="button" class="secondary" data-action="clear-car">إزالة التفضيل</button></div>`;
    return `<section class="my-car-selected" aria-labelledby="selected-car-title">
      <div class="my-car-selected-head">${makeMark(mk,'my-car-vehicle-mark')}<div>
      <span class="my-car-eyebrow">السيارة المفضّلة</span>
      <h2 id="selected-car-title">${carEsc(selectedCarName(ui.car))}</h2>
      <p>راجع مواصفات القطعة ورقمها قبل الطلب. بيانات السيارة وحدها لا تضمن التوافق.</p></div><span class="my-car-favorite">${carIcon('check',13)}محددة</span></div>
      <div class="my-car-detail-grid"><div><span>الصانع</span><b>${carEsc(mk?.name||ui.car.mk)}</b></div><div><span>الموديل</span><b>${carEsc(md?.name||ui.car.md)}</b></div><div><span>سنة الصنع</span><b>${carEsc(ui.car.yr)}</b></div></div>
      <button class="my-car-engine" type="button" data-action="edit-engine" ${ui.confirm?'disabled':''}>${carIcon('wrench',17)}<span>سعة المحرك</span>${capacity}<b>${!available?'التفاصيل':ui.car.cc?'تعديل':'إضافة'}</b></button>
      ${actions}</section>`;
  }
  function emptyState(){
    return `<section class="my-car-empty"><div class="my-car-empty-art"><span>${carIcon('vehicle',35)}</span><i></i><i></i></div><span class="my-car-eyebrow">ما في سيارة محددة</span><h2>خلّي البحث يعرف سيارتك</h2><p>اختَر الصانع والموديل وسنة الصنع. يمكنك إضافة سعة المحرك لاحقًا.</p><button type="button" class="primary" data-action="start-picker">${carIcon('plus',17)}تعيين السيارة المفضّلة</button><small>${carIcon('info',14)}يمكنك تغييرها بأي وقت من حسابك.</small></section>`;
  }
  function guestState(){return `<section class="my-car-gate"><div class="my-car-gate-icon">${carIcon('user',29)}</div><span class="my-car-eyebrow">ميزة للحساب المسجّل</span><h2>سجّل دخولك لتحفظ سيارتك</h2><p>سيارتك المفضّلة ترتبط بحسابك حتى تبقى متاحة معك أثناء البحث والشراء.</p><button type="button" class="primary" data-action="login">الدخول برقم الموبايل${carIcon('chev',16)}</button></section>`;}
  function loadingState(){return `<section class="my-car-loading" aria-label="جارٍ تحميل السيارة"><i></i><i></i><i></i><div></div><div></div><div></div></section>`;}
  function errorState(){
    const {kind,next}=ui.pending;
    const title={clear:'تعذّرت إزالة السيارة',clearEngine:'تعذّرت إزالة السعة',engine:'تعذّر حفظ سعة المحرك',save:'تعذّر حفظ السيارة'}[kind];
    const summary=car=>car?`${carEsc(selectedCarName(car))}${car.cc?` · <bdi dir="ltr">${carEsc(car.cc)} cc</bdi>`:''}`:'لا توجد سيارة محفوظة';
    const proposal=kind==='clear'?'<p>بقيت السيارة محفوظة. أعد المحاولة لإزالتها.</p>':
      `<div><dt>التعديل غير المحفوظ</dt><dd>${summary(next)}${kind==='clearEngine'?' · دون سعة':''}</dd></div>`;
    return `<section class="my-car-error" role="alert">
      <h2>${carIcon('alert',20)}${title}</h2>
      <dl><div><dt>${!ui.saved&&ui.car?'سيارة المثال':'التفضيل الحالي'}</dt><dd>${summary(ui.car)}</dd></div>${kind==='clear'?'':proposal}</dl>
      ${kind==='clear'?proposal:''}
      <div class="my-car-retry-actions">
        <button type="button" class="primary" data-action="retry">${carIcon('ret',16)}إعادة المحاولة</button>
        <button type="button" class="secondary" data-action="cancel-retry">إلغاء</button>
      </div>
    </section>`;
  }
  function render(){
    if(ui.view==='loading'){root.innerHTML=hero()+`<main class="my-car-content">${loadingState()}</main>`;return;}
    if(ui.view==='guest'){root.innerHTML=hero()+`<main class="my-car-content">${guestState()}</main>`;return;}
    if(ui.saving || ui.view==='error'){
      const progress=ui.saving?`<div class="my-car-saving" role="status">${carIcon('clock',20)}<b>${ui.pending.kind==='clear'?'جارٍ إزالة السيارة…':'جارٍ حفظ السيارة…'}</b></div>`:errorState();
      root.innerHTML=hero()+`<main class="my-car-content">${progress}</main>`;
      root.querySelector('.my-car-error,.my-car-saving').scrollIntoView({block:'nearest'});
      return;
    }
    const body=ui.view==='picker'?picker():ui.view==='selected'?carSummary():emptyState();
    root.innerHTML=hero()+`<main class="my-car-content">${ui.message?`<div class="my-car-toast" role="status">${carIcon('check',15)}${carEsc(ui.message)}</div>`:''}${body}<p class="my-car-footnote">${carIcon('shield',15)}بيانات السيارة تظل ضمن تفضيلات بحثك ولا تُستخدم لعرض موقعك أو معلومات اتصالك.</p></main>`;
    if(ui.view==='picker'){root.querySelector('.my-car-picker')?.scrollIntoView({block:ui.step==='engine'?'nearest':'start'});root.querySelector('[data-role="car-search"]')?.focus({preventScroll:true});}else if(ui.view==='selected')root.querySelector('.my-car-selected')?.scrollIntoView({block:'nearest'});
  }
  function startPicker(){
    ui.view='picker';ui.step='make';ui.search='';ui.message='';ui.draft=ui.car?{...ui.car}:{mk:'',md:'',yr:'',cc:''};render();
  }
  let writeTimer,noticeTimer;
  function cancelEdit(){
    window.clearTimeout(writeTimer);
    ui.pending=null;ui.confirm=false;ui.saving=false;ui.engineChange=null;
    ui.view=validCar(ui.car)?'selected':'empty';ui.message='';render();
  }
  function commitPending(){
    if(guest||ui.saving||!ui.pending)return;
    const {kind,next}=ui.pending;
    if(carPreference.same(ui.saved,next)&&ui.saved.cc===next.cc)return cancelEdit();
    ui.saving=true;
    render();
    writeTimer=window.setTimeout(()=>{
      ui.saving=false;
      if(!writeCar(next,kind)){ui.view='error';render();return;}
      ui.car=next;
      ui.saved=next;
      ui.pending=null;
      ui.view=next?'selected':'empty';
      ui.message=kind==='clear'?'أزلنا السيارة من تفضيلات البحث':kind==='clearEngine'?'أزلنا السعة وأبقينا السيارة':'حفظنا تفضيل السيارة';
      render();
      window.clearTimeout(noticeTimer);
      noticeTimer=window.setTimeout(()=>{root.querySelector('.my-car-toast')?.remove();ui.message='';},2600);
    },360);
  }
  window.addEventListener('pagehide',()=>{if(ui.saving)cancelEdit();});
  function choose(value){
    if(ui.step==='make'){ui.draft.mk=value;ui.draft.md='';ui.draft.yr='';ui.draft.cc='';ui.step='model';}
    else if(ui.step==='model'){ui.draft.md=value;ui.draft.yr='';ui.draft.cc='';ui.step='year';}
    else {
      if(ui.step==='year'){
        ui.draft.yr=value;
        ui.draft.cc=carPreference.same(ui.car,ui.draft)?ui.car.cc:'';
      }else{
        const choices=capacities(ui.car);
        if(!choices.includes(value))return;
        if(ui.car.cc&&!choices.includes(ui.car.cc)){ui.engineChange=value;render();return;}
        ui.draft.cc=value;
      }
      ui.pending={kind:ui.step==='year'?'save':'engine',next:{...ui.draft}};
      return commitPending();
    }
    ui.search='';render();
  }
  function goStep(step){
    if(step==='model'&&!ui.draft.mk)return;
    if(step==='year'&&!ui.draft.md)return;
    if(step==='engine'&&!ui.draft.yr)return;
    ui.step=step;ui.search='';render();
  }
  function back(){
    if(!ui.pending&&ui.engineChange!==null){ui.engineChange=null;render();return;}
    if(ui.pending||ui.confirm||ui.view==='picker')return cancelEdit();
    if(from==='account'&&window.history.length>1){window.history.back();return;}
    window.location.assign('../../index.html#as='+(guest?'guest':persona));
  }
  root.addEventListener('click',event=>{
    const action=event.target.closest('[data-action]')?.dataset.action;
    if(!action)return;
    if(action==='back'){back();return;}
    if(ui.saving)return;
    if(action==='login')return authJourney.start('my-car');
    if(guest)return;
    if(action==='edit-engine'){ui.draft={...ui.car};ui.view='picker';ui.message='';goStep('engine');return;}
    if(action==='clear-engine'&&ui.car?.cc){ui.engineChange='';render();return;}
    if(action==='cancel-engine'){ui.engineChange=null;render();return;}
    if(action==='confirm-engine'&&ui.engineChange!==null){
      ui.pending={kind:ui.engineChange?'engine':'clearEngine',next:{...ui.car,cc:ui.engineChange}};
      ui.engineChange=null;
      return commitPending();
    }
    if(action==='start-picker'||action==='change-car'){startPicker();return;}
    if(action==='close-picker'||action==='keep-engine')return cancelEdit();
    if(action==='car-step'){goStep(event.target.closest('[data-action]').dataset.step);return;}
    if(action==='car-option'){choose(event.target.closest('[data-action]').dataset.value);return;}
    if(action==='clear-car'){ui.message='';ui.confirm=true;render();return;}
    if(action==='cancel-clear'){ui.confirm=false;render();return;}
    if(action==='confirm-clear'&&ui.confirm){
      ui.confirm=false;
      ui.pending={kind:'clear',next:null};
      return commitPending();
    }
    if(action==='retry')return commitPending();
    if(action==='cancel-retry')return cancelEdit();
  });
  root.addEventListener('input',event=>{
    if(!event.target.matches('[data-role="car-search"]'))return;
    ui.search=event.target.value;
    root.querySelector('[data-role="car-results"]').innerHTML=options();
  });
  render();
})();
