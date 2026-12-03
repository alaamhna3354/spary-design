/* SH-08 — My Car. Standalone customer surface; the live catalog remains the source of make/model labels. */
(function(){
  'use strict';

  const root=document.getElementById('my-car-app');
  if(!root)return;

  const query=new URLSearchParams(window.location.search);
  const requestedState=query.get('state')||'default';
  const from=query.get('from')||'';
  const demoCar={mk:'hyundai',md:'avante',yr:'2013',cc:'1600'};
  const carEsc=value=>String(value??'').replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
  const carIcon=(name,size=20)=>typeof ic==='function'?ic(name,size):'';
  const makeName=id=>typeof makeOf==='function'?(makeOf(id)?.name||id):id;
  const modelName=(mk,id)=>typeof modelOf==='function'?(modelOf(mk,id)?.name||id):id;
  const makeRecord=id=>typeof makeOf==='function'?makeOf(id):null;
  const modelRecord=(mk,id)=>typeof modelOf==='function'?modelOf(mk,id):null;
  const readCar=()=>{
    try{
      const value=JSON.parse(localStorage.getItem('spary-mycar')||'null');
      return value&&value.mk&&value.md&&value.yr?{...value,cc:value.cc||''}:null;
    }catch{return null;}
  };
  const writeCar=car=>{
    try{localStorage.setItem('spary-mycar',JSON.stringify(car));return true;}catch{return false;}
  };
  const validCar=car=>!!(car&&car.mk&&car.md&&car.yr&&car.cc);
  const initialCar=requestedState==='empty'||requestedState==='error'?null:(readCar()||demoCar);
  const ui={
    view:requestedState==='guest'?'guest':requestedState==='error'?'error':requestedState==='loading'?'loading':validCar(initialCar)?'selected':'empty',
    car:initialCar,
    draft:{mk:'',md:'',yr:'',cc:''},
    step:'make',
    search:'',
    saving:false,
    message:''
  };

  function titleFor(step){return step==='make'?'اختَر الصانع':step==='model'?'اختَر الموديل':step==='year'?'اختَر سنة الصنع':'اختَر سعة المحرك';}
  function stepLabel(step){return step==='make'?'الصانع':step==='model'?'الموديل':step==='year'?'السنة':'المحرك';}
  function draftKey(step){return step==='year'?'yr':step==='engine'?'cc':step;}
  function selectedLabel(step){
    if(step==='make')return ui.draft.mk?makeName(ui.draft.mk):'';
    if(step==='model')return ui.draft.md?modelName(ui.draft.mk,ui.draft.md):'';
    if(step==='year')return ui.draft.yr||'';
    return ui.draft.cc?`${ui.draft.cc}cc`:'';
  }
  function selectedCarName(car){return [makeName(car.mk),modelName(car.mk,car.md),car.yr,car.cc?`${car.cc}cc`:'' ].filter(Boolean).join(' ');}
  function hero(){
    const copy=ui.view==='selected'?'سيارتك جاهزة لتوصلك للقطع المطابقة.':ui.view==='empty'?'عيّنها مرة، وخلي البحث يفهم سيارتك.':ui.view==='guest'?'احفظ سيارتك بعد تسجيل الدخول.':'نجهّز لك مساحة السيارة المفضّلة.';
    return `<header class="surface-page-hero surface-page-hero--generic my-car-page-hero">
      <div class="surface-page-top">
        <button class="surface-top-action" data-action="back" aria-label="رجوع">${carIcon('back')}</button>
      <div class="surface-page-brand surface-page-brand--page-title">${carIcon('vehicle',40)}<span>سيارتي</span></div>
        <div class="surface-page-top-actions"><span class="surface-top-action my-car-top-mark" aria-hidden="true">${carIcon('vehicle',18)}</span></div>
      </div>
      <div class="surface-page-copy"><h1>سيارتك، <em>وصلة أدق.</em></h1><p>${copy}</p></div>
      <div class="surface-page-context surface-page-context--static my-car-context"><span class="surface-page-context__icon">${carIcon('shield',18)}</span><span class="surface-page-context__copy"><small>تفضيل بحث خاص بحسابك</small><b>نستخدمه لمطابقة القطع والعروض</b></span><span class="my-car-context-dot"></span></div>
    </header>`;
  }
  function steps(){
    const order=['make','model','year','engine'];
    return `<nav class="my-car-steps" aria-label="خطوات تعيين السيارة">${order.map((step,index)=>{
      const complete=!!selectedLabel(step);
      const active=ui.step===step;
      const enabled=step==='make'||(step==='model'&&ui.draft.mk)||(step==='year'&&ui.draft.md)||(step==='engine'&&ui.draft.yr);
      return `<button type="button" class="my-car-step ${active?'is-active':''} ${complete&&!active?'is-complete':''}" data-action="car-step" data-step="${step}" ${enabled?'':'disabled'} aria-current="${active?'step':'false'}"><span>${complete&&!active?carIcon('check',13):index+1}</span><b>${complete&&!active?carEsc(selectedLabel(step)):stepLabel(step)}</b></button>`;
    }).join('<i aria-hidden="true"></i>')}</nav>`;
  }
  function searchField(){
    const placeholder=ui.step==='make'?'ابحث عن الصانع':'ابحث عن الموديل';
    if(ui.step==='year'||ui.step==='engine')return '';
    return `<label class="my-car-search"><span class="sr-only">${placeholder}</span>${carIcon('search',18)}<input type="search" data-role="car-search" value="${carEsc(ui.search)}" placeholder="${placeholder}" autocomplete="off"></label>`;
  }
  function options(){
    let values=[];
    if(ui.step==='make')values=(typeof MAKES!=='undefined'?MAKES:[]).map(item=>({id:item.id,label:item.name,sub:'صانع السيارة'}));
    else if(ui.step==='model'){const mk=makeRecord(ui.draft.mk);values=(mk?.models||[]).map(item=>({id:item.id,label:item.name,sub:mk.name}));}
    else if(ui.step==='year')values=Array.from({length:19},(_,index)=>({id:String(2026-index),label:String(2026-index),sub:'سنة الصنع'}));
    else values=['1000','1200','1400','1600','1800','2000','2400','3000'].map(cc=>({id:cc,label:`${cc}cc`,sub:'سعة المحرك'}));
    const needle=ui.search.trim().toLocaleLowerCase('ar');
    if(needle)values=values.filter(item=>`${item.label} ${item.sub}`.toLocaleLowerCase('ar').includes(needle));
    if(!values.length)return `<div class="my-car-no-results"><span>${carIcon('search',22)}</span><b>ما لقينا نتيجة مطابقة</b><small>جرّب كتابة اسم أقصر أو امسح البحث.</small></div>`;
    return `<div class="my-car-options" role="listbox" aria-label="${titleFor(ui.step)}">${values.map((item,index)=>{
      const selected=selectedLabel(ui.step)===item.label||String(ui.draft[draftKey(ui.step)]||'')===item.id;
      const brand=ui.step==='make'?`<span class="my-car-brand-mark">${carEsc(item.label.slice(0,1))}</span>`:`<span class="my-car-option-icon">${carIcon(ui.step==='year'?'clock':ui.step==='engine'?'wrench':'car',18)}</span>`;
      return `<button type="button" class="my-car-option ${selected?'is-selected':''}" data-action="car-option" data-value="${carEsc(item.id)}" style="--option-index:${index}" role="option" aria-selected="${selected}">${brand}<span><b>${carEsc(item.label)}</b><small>${carEsc(item.sub)}</small></span>${selected?`<i>${carIcon('check',14)}</i>`:carIcon('chev',16)}</button>`;
    }).join('')}</div>`;
  }
  function picker(){
    const pickerBody=ui.saving?`<div class="my-car-saving" role="status">${carIcon('clock',20)}<b>عم نحفظ سيارتك المفضّلة…</b><small>لحظة ونجهّز لك القطع المطابقة.</small></div>`:`${searchField()}${options()}`;
    return `<section class="my-car-picker ${ui.saving?'is-saving':''}" aria-labelledby="picker-title" aria-busy="${ui.saving}"><div class="my-car-section-heading"><div><span class="my-car-eyebrow">تعيين السيارة</span><h2 id="picker-title">${titleFor(ui.step)}</h2><p>${ui.step==='make'?'ابدأ بالصانع، وبعدها نكمل معك خطوة خطوة.':ui.step==='model'?'اختَر الموديل المطابق لسيارتك.':ui.step==='year'?'اختَر سنة الصنع حتى تكون المطابقة أدق.':'آخر خطوة: اختَر سعة المحرك.'}</p></div><button type="button" class="my-car-close" data-action="close-picker" aria-label="إغلاق الاختيار" ${ui.saving?'disabled':''}>${carIcon('x',18)}</button></div>${steps()}${pickerBody}</section>`;
  }
  function carSummary(){
    const mk=makeRecord(ui.car.mk),md=modelRecord(ui.car.mk,ui.car.md);
    return `<section class="my-car-selected" aria-labelledby="selected-car-title"><div class="my-car-selected-head"><div class="my-car-vehicle-mark">${carIcon('vehicle',30)}</div><div><span class="my-car-eyebrow">السيارة المفضّلة</span><h2 id="selected-car-title">${carEsc(selectedCarName(ui.car))}</h2><p>هذه السيارة مستخدمة لمطابقة القطع والعروض المناسبة.</p></div><span class="my-car-favorite">${carIcon('check',13)}محددة</span></div><div class="my-car-detail-grid"><div><span>الصانع</span><b>${carEsc(mk?.name||ui.car.mk)}</b></div><div><span>الموديل</span><b>${carEsc(md?.name||ui.car.md)}</b></div><div><span>سنة الصنع</span><b>${carEsc(ui.car.yr)}</b></div><div><span>المحرك</span><b>${carEsc(ui.car.cc)}cc</b></div></div><div class="my-car-selected-actions"><button type="button" class="primary" data-action="change-car">${carIcon('swap',17)}تغيير السيارة</button><button type="button" class="secondary" data-action="clear-car">إزالة التفضيل</button></div></section>`;
  }
  function emptyState(){
    return `<section class="my-car-empty"><div class="my-car-empty-art"><span>${carIcon('vehicle',35)}</span><i></i><i></i></div><span class="my-car-eyebrow">ما في سيارة محددة</span><h2>خلّي البحث يعرف سيارتك</h2><p>اختَر الصانع والموديل وسنة الصنع وسعة المحرك، وبتصير القطع والعروض المطابقة أسهل بالوصول.</p><button type="button" class="primary" data-action="start-picker">${carIcon('plus',17)}تعيين السيارة المفضّلة</button><small>${carIcon('info',14)}يمكنك تغييرها بأي وقت من حسابك.</small></section>`;
  }
  function guestState(){return `<section class="my-car-gate"><div class="my-car-gate-icon">${carIcon('user',29)}</div><span class="my-car-eyebrow">ميزة للحساب المسجّل</span><h2>سجّل دخولك لتحفظ سيارتك</h2><p>سيارتك المفضّلة ترتبط بحسابك حتى تبقى متاحة معك أثناء البحث والشراء.</p><button type="button" class="primary" data-action="login">الدخول برقم الموبايل${carIcon('chev',16)}</button></section>`;}
  function loadingState(){return `<section class="my-car-loading" aria-label="جارٍ تحميل السيارة"><i></i><i></i><i></i><div></div><div></div><div></div></section>`;}
  function errorState(){return `<section class="my-car-error" role="alert"><span>${carIcon('alert',28)}</span><h2>ما قدرنا نحفظ السيارة</h2><p>جرّب مرة ثانية. ما تغير أي تفضيل محفوظ عندك.</p><button type="button" class="primary" data-action="retry">المحاولة مرة ثانية${carIcon('ret',16)}</button></section>`;}
  function render(){
    if(ui.view==='loading'){root.innerHTML=hero()+`<main class="my-car-content">${loadingState()}</main>`;return;}
    if(ui.view==='guest'){root.innerHTML=hero()+`<main class="my-car-content">${guestState()}</main>`;return;}
    if(ui.view==='error'){root.innerHTML=hero()+`<main class="my-car-content">${errorState()}</main>`;return;}
    const body=ui.view==='picker'?picker():ui.view==='selected'?carSummary():emptyState();
    root.innerHTML=hero()+`<main class="my-car-content">${ui.message?`<div class="my-car-toast" role="status">${carIcon('check',15)}${carEsc(ui.message)}</div>`:''}${body}<p class="my-car-footnote">${carIcon('shield',15)}بيانات السيارة تظل ضمن تفضيلات بحثك ولا تُستخدم لعرض موقعك أو معلومات اتصالك.</p></main>`;
    if(ui.view==='picker')root.querySelector('[data-role="car-search"]')?.focus();
  }
  function startPicker(){
    ui.view='picker';ui.step='make';ui.search='';ui.message='';ui.draft=ui.car?{...ui.car}:{mk:'',md:'',yr:'',cc:''};render();
  }
  function choose(value){
    if(ui.step==='make'){ui.draft.mk=value;ui.draft.md='';ui.draft.yr='';ui.draft.cc='';ui.step='model';}
    else if(ui.step==='model'){ui.draft.md=value;ui.draft.yr='';ui.draft.cc='';ui.step='year';}
    else if(ui.step==='year'){ui.draft.yr=value;ui.draft.cc='';ui.step='engine';}
    else {ui.draft.cc=value;ui.saving=true;render();window.setTimeout(()=>{
      const next={mk:ui.draft.mk,md:ui.draft.md,yr:ui.draft.yr,cc:ui.draft.cc};
      if(requestedState==='error'){ui.saving=false;ui.view='error';render();return;}
      if(!writeCar(next)){ui.saving=false;ui.view='error';render();return;}
      ui.car=next;ui.saving=false;ui.view='selected';ui.message=`حفظنا سيارتك: ${selectedCarName(next)}`;render();
      window.setTimeout(()=>{ui.message='';render();},2600);
    },360);return;}
    ui.search='';render();
  }
  function goStep(step){
    if(step==='model'&&!ui.draft.mk)return;
    if(step==='year'&&!ui.draft.md)return;
    if(step==='engine'&&!ui.draft.yr)return;
    ui.step=step;ui.search='';render();
  }
  function back(){
    if(ui.view==='picker'){ui.view=validCar(ui.car)?'selected':'empty';ui.message='';render();return;}
    if(from||window.history.length>1){window.history.back();return;}
    window.location.assign('../../index.html#as=customer');
  }
  root.addEventListener('click',event=>{
    const action=event.target.closest('[data-action]')?.dataset.action;
    if(!action)return;
    if(ui.saving&&['car-step','car-option','close-picker'].includes(action))return;
    if(action==='back'){back();return;}
    if(action==='login'){window.location.assign('../SH-02-auth/index.html?returnTo=/account/my-car');return;}
    if(action==='start-picker'||action==='change-car'){startPicker();return;}
    if(action==='close-picker'){ui.view=validCar(ui.car)?'selected':'empty';ui.message='';render();return;}
    if(action==='car-step'){goStep(event.target.closest('[data-action]').dataset.step);return;}
    if(action==='car-option'){choose(event.target.closest('[data-action]').dataset.value);return;}
    if(action==='clear-car'){try{localStorage.removeItem('spary-mycar');}catch{}ui.car=null;ui.view='empty';ui.message='أزلنا السيارة من تفضيلات البحث';render();return;}
    if(action==='retry'){ui.view='empty';ui.message='';render();return;}
  });
  root.addEventListener('input',event=>{if(event.target.matches('[data-role="car-search"]')){ui.search=event.target.value;render();}});
  render();
})();
