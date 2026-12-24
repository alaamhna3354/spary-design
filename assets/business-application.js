'use strict';

// Shared by the two business applications. Attachments are named review
// examples only. No local file picker or real identity documents are required.
window.businessApplication=(role,icons,sprite)=>{
  const seller=role==='merchant', label=seller?'التاجر':'المورّد';
  const business=seller?'المتجر':'المنشأة', field=seller?'store-name':'business-name';
  const app=document.getElementById(role+'-application-app'), tools=document.getElementById('application-tools');
  const p=new URLSearchParams(location.search), initial=p.get('state')||'default';
  const actors=window.SparyRoleContext, catalog=window.SparySpecialties;
  const person=actors.resolve(p.get('persona')||'customer'),ns=actors.namespace();
  const blocked=['permission','unauthorized','denied','suspended','blocked','locked'].includes(initial);
  const guest=initial==='guest'||person==='guest'||p.get('persona')==='guest';
  const canManage=!guest && !blocked && actors.has(person,role);
  const scope=person+':'+ns+':'+role;
  const key='spary-application-v2:'+scope, revisionKey='spary-business-terms:'+role;
  const valid=()=>!guest&&!blocked&&actors.resolve(person)===person && ns===actors.namespace();
  const get=key=>JSON.parse(sessionStorage.getItem(key)||'null');
  const put=(key,row)=>sessionStorage.setItem(key,JSON.stringify(row));
  const esc=v=>String(v??'').replace(/[<>&"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const areas=['عمّان','الزرقاء','إربد','العقبة'];
  const options=catalog.options(role);
  const titleOf=id=>options.find(o=>o.id===id)?.label;
  const documentLabels={commercial:'السجل التجاري',identity:'هوية صاحب الحساب',storefront:'صورة المحل',premises:'صورة المقر',agency:'إثبات اعتماد الوكالة'};
  const commission='تُحتسب العمولة على ثمن القطع المحصّل فقط، وتُفصل عنه أجرة التوصيل. لا عمولة على الإلغاء. بعد التحصيل لا تُردّ العمولة تلقائيًا عند الإرجاع، ويمكن طلب مراجعتها بشكوى.';
  const specialtyRule=seller?'يمكنك فتح متجر دون اختصاص. لشراء الجملة تحتاج اختصاصًا معتمدًا يطابق القطعة.':'الاختصاصات اختيارية. تظهر أسعار الجملة للتجّار المقبولين عند تطابق اختصاصاتهم المعتمدة مع القطعة.';
  const initialDraft=()=>({id:crypto.randomUUID(),revision:0,step:'details',name:ns?'':seller?'مركز النشامى لقطع الكوري':'شركة الوصلة لقطع الغيار بالجملة',
    governorate:'عمّان',area:ns?'':'ماركا الشمالية — شارع الجيش',agency:false,specialties:[],docs:{},consent:null,status:'draft'});
  let draft=initialDraft(),revision=1,failed=false,stale=false,notice='',error=false,selection='';
  let previewIssue=['offline','error','save-error'].includes(initial)?initial:'';
  const offline=()=>!navigator.onLine || previewIssue==='offline';
  function version(){
    const latest=Number(get(revisionKey)||1);
    return Math.max(latest,p.get('terms')==='2'||p.get('businessTerms')==='2'?2:1);
  }
  function load(){
    if(!valid())return;
    try{
      revision=version();
      if(revision>1)put(revisionKey,revision);
      const stored=get(key);
      if(stored)draft=stored;
      if(draft.consent && draft.consent!==revision){draft.consent=null;stale=true;}
      draft.specialties=draft.specialties.filter(titleOf);
      failed=false;
    }catch{failed=true;}
  }
  load();
  const approved=()=>draft.status==='approved';
  const locked=()=>draft.status==='pending'||approved();
  const keys=()=>['commercial','identity',seller?'storefront':'premises',...(seller&&draft.agency?['agency']:[])];
  const count=()=>keys().filter(k=>!!draft.docs[k]).length;
  const infoReady=()=>draft.name.trim() && areas.includes(draft.governorate) && draft.area.trim();
  const ready=()=>!!infoReady() && count()===keys().length;
  const agreed=()=>draft.consent===revision;
  const labelStatus=()=>draft.status==='pending'?'قيد المراجعة':approved()?'مقبول':!ready()?'غير مكتمل':!agreed()?'بانتظار موافقتك':'جاهز للإرسال';
  const info=['details','review','documents'].includes(draft.step)?draft.step:'details';
  let state=guest?'guest':blocked?'denied':initial==='loading'?'loading':canManage?'specialties':
    initial==='specialties'?'denied':locked()?draft.status:previewIssue?'issue':
    ['approved','accepted','pending','rejected','eligibility','eligibility-review','review','documents'].includes(initial)?
      (initial==='accepted'?'approved':initial):draft.status==='rejected'?'rejected':info;
  if(initial==='agency' && !locked() && seller)draft.agency=true;
  const current=()=>{
    if(!valid())throw Error('جدّد الدخول بالحساب صاحب الطلب.');
    const saved=get(key);
    if((saved && saved.id!==draft.id) || (saved?.revision||0)!==draft.revision)
      throw Error('تغيّر الطلب. افتح آخر نسخة قبل المتابعة.');
    if(version()!==revision){
      revision=version();draft.consent=null;stale=true;
    }
  };
  function save(changes={}){
    current();
    const next={...draft,...changes,revision:draft.revision+1};
    put(key,next);draft=next;failed=false;
  }
  const action=(name,label,secondary=false,disable=false,attrs='')=>`<button type="button" class="merchant-${secondary?'secondary':'primary'}" data-action="${name}" ${disable?'disabled':''} ${attrs}>${label}</button>`;
  const pair=(...actions)=>`<div class="merchant-actions">${actions.join('')}</div>`;
  const note=(text,tone=false)=>`<div class="merchant-inline-notice${tone?' merchant-inline-notice--error':''}" role="${tone?'alert':'status'}">${tone?icons.alert:icons.check}<span>${esc(text)}</span></div>`;
  const infoBox=(title,body)=>`<aside class="merchant-agency-note">${icons.shield}<span><b>${title}</b><br>${body}</span></aside>`;
  const title=()=>state==='specialties'?'اختصاصاتي':'طلب صفة '+(seller?'تاجر':'مورّد');
  const top=()=>`<header class="merchant-topbar"><button class="merchant-icon-button merchant-topbar__back" type="button" data-action="back" aria-label="رجوع">${icons.back}</button><h2 class="merchant-topbar__title">${title()}</h2><span></span></header>`;
  const intro=(h,body,tag)=>`<section class="merchant-intro"><h1>${h}</h1><p>${body}</p><span class="merchant-intro__tag">${icons[seller?'store':'box']}${tag}</span></section>`;
  const steps=idx=>`<ol class="merchant-progress" aria-label="مراحل الطلب">${['بيانات '+business,'المستندات','المراجعة'].map((name,i)=>`<li ${i===idx?'aria-current="step"':''}><span class="merchant-progress__bar merchant-progress__bar--${i===idx?'active':i<idx?'complete':'future'}"></span><span class="merchant-progress__label${i===idx?' merchant-progress__label--active':''}">${name}</span></li>`).join('')}</ol>`;
  const panel=(name,meta,body)=>`<section class="merchant-panel"><div class="merchant-panel__head"><h2>${name}</h2><span class="merchant-panel__meta">${meta}</span></div>${body}</section>`;
  const textField=(id,name,value)=>`<div class="merchant-field"><label for="${role}-${id}">${name}</label><input id="${role}-${id}" type="text" required value="${esc(value)}"></div>`;
  const choices=(rows,selected)=>`<div class="merchant-specialties__grid">${rows.map(({id,label})=>{
    const checked=selected.includes(id);
    return `<button class="merchant-specialty-option${checked?' merchant-specialty-option--selected':''}" type="button" data-action="toggle-specialty" data-value="${esc(id)}" aria-pressed="${checked}"><span class="merchant-specialty-option__mark">${checked?icons.check:''}</span><span class="merchant-specialty-option__copy"><strong>${esc(label)}</strong></span></button>`;
  }).join('')}</div>`;
  const specialtySelector=()=>`<fieldset class="merchant-field merchant-specialties"><legend>الاختصاصات · اختياري</legend><p class="merchant-field__hint">${specialtyRule}</p>
    ${choices(options,draft.specialties)}</fieldset>`;
  const shopType=()=>`<fieldset class="merchant-field merchant-choice" role="radiogroup" aria-label="نوع المتجر"><legend>نوع المتجر</legend>
    ${[['store','متجر قطع','متجر مستقل'],['agency','وكالة','إثبات إضافي']].map(([value,label,hint])=>{
      const chosen=draft.agency===(value==='agency');
      return `<button class="merchant-choice__option${chosen?' merchant-choice__option--selected':''}" type="button" role="radio" data-action="agency-choice" data-value="${value}" aria-checked="${chosen}"><strong>${label}</strong><span>${hint}</span></button>`;
    }).join('')}</fieldset>
    ${draft.agency?infoBox('إثبات الوكالة','لا تظهر الشارة إلا بعد اعتماد الإدارة للمستند.'):''}`;
  function details(){
    return intro(seller?'ابدأ مساحة متجرك.':'جهّز نشاط التوريد.','تراجع الإدارة البيانات والوثائق قبل تفعيل الصفة. تُحتسب العمولة على قيمة القطع المحصّلة فقط.',seller?'متجر مستقل أو وكالة':'توريد جملة للتجّار')+steps(0)+
      panel('بيانات '+business,'1 من 3',`${textField(field,'اسم '+business,draft.name)}${seller?shopType():''}
      <div class="merchant-field"><label for="${role}-governorate">المحافظة</label><select id="${role}-governorate">${areas.map(t=>`<option ${t===draft.governorate?'selected':''}>${t}</option>`).join('')}</select></div>
      ${textField('area','المنطقة والعنوان المختصر',draft.area)}${specialtySelector()}`)+
      `<p class="merchant-footnote">يمكنك العودة إلى مسودتك في هذا التبويب.</p>`+
      pair(`<span class="merchant-panel__meta" data-save-label>${!failed&&draft.revision?'مسودة محفوظة':'بيانات الطلب'}</span>`,action('next-documents','حفظ ومتابعة'));
  }
  function documents(){
    const rows=keys().map(k=>`<div class="merchant-document-row${draft.docs[k]?' merchant-document-row--done':''}">
      <span class="merchant-document-row__icon">${draft.docs[k]?icons.check:icons.file}</span>
      <span class="merchant-document-row__copy"><b>${documentLabels[k]}</b><span>${draft.docs[k]?'أُضيف مستند تجريبي':'صورة واضحة أو PDF'}</span></span>
      <button class="merchant-document-row__action" data-action="upload" data-document="${k}" aria-label="${draft.docs[k]?'تبديل':'إضافة'} ${documentLabels[k]}">${draft.docs[k]?'تبديل':'إضافة'}</button></div>`).join('');
    return intro('وثائق '+business+'.','تبقى وثائق القبول خاصة بالمراجعة ولا تظهر للمشترين.','الوثائق المطلوبة')+steps(1)+
      panel('المستندات المطلوبة',`<bdi>${count()} / ${keys().length}</bdi>`,`<div class="merchant-document-list">${rows}</div>`)+
      `<p class="merchant-footnote">تستخدم هذه المعاينة مستندات تجريبية دون رفع ملفاتك.</p>`+
      pair(action('back-details','تعديل البيانات',true),action('to-review','مراجعة الطلب',false,!ready()));
  }
  const termLabel=()=>`شروط ${label} · الإصدار ${revision}`;
  function review(){
    const rows=[['اسم '+business,draft.name||'ناقص'],...(seller?[['النوع',draft.agency?'وكالة':'متجر قطع مستقل']]:[]),
      ['الاختصاصات',draft.specialties.map(titleOf).join('، ')||'دون اختصاص'],['الموقع',[draft.governorate,draft.area].filter(Boolean).join(' · ')],
      ['المستندات',count()+' من '+keys().length]];
    const missing=keys().filter(k=>!draft.docs[k]).map(k=>documentLabels[k]);
    const consent=`<button type="button" data-action="read-terms" class="ba-legal">${termLabel()}${icons.file}</button>
      <label class="merchant-terms"><input id="${role}-terms" type="checkbox" data-action="consent" ${agreed()?'checked':''} ${!ready()?'disabled':''}><span>أوافق على شروط ${label} بالإصدار ${revision}، وأؤكد صحة بيانات ${business} ومستنداته.</span></label>`;
    return intro('راجع طلبك قبل الإرسال.',locked()?'الطلب المُرسَل محفوظ للمراجعة.':'تبدأ مراجعة الإدارة بعد إرسال الطلب.',labelStatus())+steps(2)+
      panel('ملخص الطلب',labelStatus(),`<div class="merchant-summary">${rows.map(([k,v])=>`<div class="merchant-summary__row"><span>${k}</span><b>${esc(v)}</b></div>`).join('')}</div>
      ${missing.length?note('أضف '+missing.join('، ')+'.',true):''}
      ${!infoReady()?note('أكمل اسم النشاط وعنوانه.',true):''}
      ${stale&&!agreed()?note('تغيّرت الشروط. راجع الإصدار الجديد ووافق عليه قبل الإرسال.',true):''}
      ${locked()?'':consent}`)+
      (locked()?pair(action('status','العودة إلى حالة الطلب')):pair(action(!infoReady()?'back-details':'back-documents',!infoReady()?'إكمال البيانات':missing.length?'إكمال المستندات':'تعديل المستندات',true),action('submit','إرسال للمراجعة',false,!ready()||!agreed()||offline())));
  }
  function manage(){
    const data=catalog.read(person,role);
    const list=ids=>ids.map(id=>esc(titleOf(id))).join('، ');
    const open=options.filter(({id})=>!['approved','pending','proof'].some(k=>data[k].includes(id)));
    if(!open.some(o=>o.id===selection))selection='';
    return intro('اختصاصات '+business+'.',specialtyRule,'حساب '+label)+
      panel('المعتمدة',String(data.approved.length),`<p class="ba-assign">${list(data.approved)||'لا يوجد اختصاص معتمد.'}</p>`)+
      (data.proof.length?panel('مطلوب إثبات','للمراجعة',data.proof.map(id=>`<p class="ba-assign">${esc(titleOf(id))} · طلبت الإدارة إثبات النشاط.</p>${action('prove','تقديم إثبات تجريبي',true,offline(),`data-value="${id}"`)}`).join('')):'')+
      (data.pending.length?panel('قيد المراجعة',String(data.pending.length),`<p class="ba-assign">${list(data.pending)}</p><p class="merchant-panel__helper">لا تُفعّل قبل موافقة الإدارة. تبقى اختصاصاتك المعتمدة فعّالة.</p>`):'')+
      (data.rejected.length?panel('لم تُعتمد','',`<p class="ba-assign">${list(data.rejected)}</p><p>يمكنك طلب المراجعة من جديد.</p>`):'')+
      (open.length?panel('إضافة اختصاص','',`<p class="merchant-field__hint">اختر اختصاصًا للمراجعة. يمكنك التقديم دون مستند، وقد تطلب الإدارة إثباتًا لاحقًا.</p>
        ${choices(open,[selection])}
        ${action('request-specialty','إرسال طلب الإضافة',false,!selection||offline())}`):'')+
      pair(action('space','العودة إلى مساحتي',true));
  }
  const statuses={
    guest:['lock','ادخل لمتابعة طلبك','تُحفظ المسودة مع حسابك.','login','الدخول برقم الهاتف'],
    denied:['lock','هذه الخطوة غير متاحة','افتح حسابك المقبول لإدارة الاختصاصات.','account','حسابي'],
    pending:['clock','طلبك قيد المراجعة','تراجع الإدارة بيانات '+business+' والمستندات. لا تتفعّل الصفة أو الاختصاصات قبل الموافقة.','account','العودة إلى حسابي'],
    approved:['check','تم قبول صفة '+label,'تغيّرت صلاحيات الحساب. جدّد الدخول برقم الحساب نفسه لفتح مساحتك ومراجعة اختصاصاتك.','renew','تجديد الدخول'],
    eligibility:['shield','أهلية النشر','تتيح الصفة المقبولة تجهيز الكتالوج. تخضع إتاحة النشر والعروض لموافقة الإدارة.','account','العودة إلى حسابي'],
    'eligibility-review':['clock','أهلية النشر قيد المراجعة','تظل المسودات محفوظة، ولا تظهر القطع للشراء قبل قبول النشر.','account','العودة إلى حسابي'],
    rejected:['alert','طلبك يحتاج تعديلًا','صورة '+(seller?'المحل':'المقر')+' غير واضحة. استبدلها ثم أعد تقديم الطلب.','resubmit','تعديل وإعادة التقديم'],
    issue:['alert','تعذّر حفظ الخطوة','تحقّق من الاتصال ثم أعد المحاولة.','retry','إعادة المحاولة'],
    loading:['clock','جارٍ تحميل الطلب','نراجع آخر حالة محفوظة.']
  };
  function status(){
    const [icon,h,copy,name,button]=statuses[state]||statuses.denied;
    const example=['approved','pending'].includes(state)&&!locked();
    return `<section class="merchant-state-panel merchant-state-panel--${icon==='alert'?'error':icon==='check'?'good':'info'}">
      <span class="merchant-state-icon">${icons[icon]}</span><h2>${h}</h2>
      <p>${example?'مثال لحالة الطلب فقط. لا يغيّر صلاحيات الحساب.':copy}</p>
      ${['approved','eligibility'].includes(state)?`<p class="merchant-state-panel__meta">${commission}</p>`:''}
      <div class="merchant-state-panel__actions">
        ${example?action('account','العودة إلى حسابي'):name?action(name,button,false,offline()&&name==='renew'):''}
        ${state==='pending'&&locked()?action('review','عرض الملخص',true):''}
        ${state==='rejected'||state==='guest'?action('account','حسابي',true):''}
      </div>
    </section>`;
  }
  function reviewTools(){
    if(!tools)return;
    tools.innerHTML='';
    if(!valid() || p.get('embedded')==='1' || window!==window.top)return;
    function control(action,text,id=''){
      return `<button type="button" data-simulate="${action}" data-value="${id}">${text}</button>`;
    }
    const header='<strong>محاكاة قرار الإدارة</strong>';
    if(!canManage){
      if(draft.status==='pending')tools.innerHTML=header+control('approve','قبول الصفة')+control('reject','طلب تصحيح صورة المقر');
      if(approved())tools.innerHTML='<strong>تجديد الدخول</strong><small>بعد تجديد الدخول يظهر اسم نشاطك مع أمثلة الكتالوج والطلبات للتجربة فقط. استخدم رقم حسابك نفسه. دون دخول سابق استخدم <bdi dir="ltr">0790000142</bdi>.</small>';
      return;
    }
    const data=catalog.read(person,role);
    tools.innerHTML=header+[...data.pending,...data.proof].map(id=>`<div>${esc(titleOf(id))}
      ${data.pending.includes(id)?control('approve','اعتماد',id)+control('proof','طلب إثبات',id):''}
      ${control('reject','رفض',id)}</div>`).join('')+
      (data.approved.length?`<details><summary>إيقاف اختصاص معتمد</summary>${data.approved.map(id=>control('revoke','إيقاف '+esc(titleOf(id)),id)).join('')}</details>`:'');
  }
  function render(move=false){
    const focus=document.activeElement?.dataset||{},scroll=app.scrollTop;
    if(!valid()&&!blocked)state='guest';
    let body;
    try{
      body=state==='specialties'?manage():state==='details'?details():state==='documents'?documents():state==='review'?review():status();
      reviewTools();
    }catch{tools.innerHTML='';body=note('تعذّر قراءة الاختصاصات. أعد فتح الصفحة.',true);}
    const message=valid() && (notice || failed || offline()&&state!=='issue')?
      note(failed?'تعذّر حفظ المسودة. راجع اختياراتك وأعد المحاولة.':notice || 'أنت غير متصل. يمكنك مراجعة المسودة دون إرسال.',error||failed||offline()):'';
    app.innerHTML=`<div class="merchant-shell">${sprite}${top()}<main class="merchant-content">${message}${body}</main></div>`;
    app.scrollTop=move?0:scroll;
    const target=move?app.querySelector('.merchant-inline-notice,h1,h2:not(.merchant-topbar__title)'):
      [...app.querySelectorAll('[data-action]')].find(el=>el.dataset.action===focus.action && el.dataset.document===focus.document&&el.dataset.value===focus.value&&!el.disabled);
    if(move&&target)target.tabIndex=-1;
    target?.focus({preventScroll:true});
  }
  const goto=next=>{state=next;notice='';error=false;render(true);};
  function next(step){
    if(!locked())save({step});
    goto(step);
  }
  function problem(e){
    notice=e.name==='Error'?e.message:'تعذّر الحفظ. تحقق من مساحة التخزين وأعد المحاولة.';
    error=true;render(true);
  }
  function navigate(folder,who,mode){
    const url=new URL('../'+folder+'/index.html',location.href);
    const query=new URLSearchParams({persona:who,role:mode,mode});
    if(folder==='SH-05-account')query.set('state',who==='guest'?'guest':'logged');
    if(p.has('specialty'))query.set('specialty',p.get('specialty'));
    if(mode!=='customer' && p.getAll('scenario').length===1 && p.get('scenario')==='active')query.set('scenario','active');
    if(p.get('embedded')==='1'||parent!==window)query.set('embedded','1');
    url.search=query;location.assign(url);
  }
  const account=()=>navigate('SH-05-account',valid()?person:'guest','customer');
  function back(){
    if(state==='review')return locked()?goto(draft.status):next('documents');
    if(state==='documents')return next('details');
    if(state==='specialties' && canManage && p.get('from')===role+'-space' && history.length>1)return history.back();
    if(state==='specialties' && canManage)return navigate(seller?'MER-02-merchant-space':'SUP-02-supplier-space',person,role);
    if(p.get('from') && history.length>1)return history.back();
    account();
  }
  function terms(){
    const dialog=document.createElement('dialog');
    dialog.className='ba-dialog';
    dialog.innerHTML=`<h2>${termLabel()}</h2><p>أؤكد صحة بيانات ${business} ووثائقه. لا أبيع قبل اعتماد الصفة وأهلية النشر.</p><p>${commission}</p>
      <p>${specialtyRule} يظل الاختصاص الجديد قيد المراجعة حتى اعتماده.</p>
      ${seller?'<p>تتطلب شارة الوكالة قبول إثبات الاعتماد.</p>':'<p>لا تظهر بيانات التوريد أو أسعاره للزبائن.</p>'}
      <form method="dialog"><button class="merchant-primary">العودة إلى المراجعة</button></form>`;
    app.append(dialog);dialog.addEventListener('close',()=>dialog.remove());dialog.showModal();
  }
  app.addEventListener('input',e=>{
    if(!valid() || state!=='details')return;
    const name={[role+'-'+field]:'name',[role+'-area']:'area',[role+'-governorate']:'governorate'}[e.target.id];
    if(!name)return;
    draft[name]=e.target.value;draft.consent=null;
    try{save();}catch{failed=true;}
    const el=app.querySelector('[data-save-label]');
    if(el)el.textContent=failed?'تعذّر حفظ المسودة':'مسودة محفوظة';
  });
  app.addEventListener('change',e=>{
    if(e.target.dataset.action!=='consent'||locked()||state!=='review')return;
    try{
      const shown=revision;current();
      if(shown===revision && ready())save({consent:e.target.checked?revision:null});
      render(shown!==revision);
    }catch(err){draft.consent=null;problem(err);}
  });
  app.addEventListener('click',e=>{
    const button=e.target.closest('[data-action]');
    if(!button||button.disabled)return;
    const {action:a,value,document:doc}=button.dataset;
    if(a==='consent')return;
    notice='';error=false;
    try{
      if(a==='login')return authJourney.start(role);
      if(a==='account')return account();
      if(a==='back')return back();
      if(!valid())return goto('denied');
      if(a==='read-terms')return terms();
      if(a==='retry'){if(!navigator.onLine)throw Error('الاتصال غير متاح بعد.');previewIssue='';load();return goto(draft.step);}
      if(a==='space')return back();
      if(a==='review'&&locked())return goto('review');
      if(a==='status')return goto(draft.status);
      if(a==='renew'&&approved()){current();return authJourney.start(role,draft.id);}
      if(state==='specialties' && canManage){
        if(a==='toggle-specialty')selection=value===selection?'':value;
        if(a==='request-specialty' || a==='prove'){
          if(offline())throw Error('الاتصال غير متاح.');
          if(a==='prove')catalog.prove(person,role,value);
          else catalog.request(person,role,selection);
          notice=a==='prove'?'أُرفق إثبات تجريبي للمراجعة.':'أُرسل طلب الاختصاص للمراجعة.';
          selection='';return render(true);
        }
        return render();
      }
      if(locked())return;
      if(a==='resubmit'){
        const docs={...draft.docs};
        delete docs[seller?'storefront':'premises'];
        save({docs,consent:null,status:'draft',step:'details'});return goto('details');
      }
      if(a==='toggle-specialty'&&titleOf(value)){
        const ids=new Set(draft.specialties);
        if(!ids.delete(value))ids.add(value);
        save({specialties:[...ids],consent:null});return render();
      }
      if(a==='agency-choice'){
        save({agency:value==='agency',consent:null});return render();
      }
      if(a==='next-documents'){
        if(!infoReady())throw Error('أدخل اسم النشاط والمنطقة قبل المتابعة.');
        return next('documents');
      }
      if(a==='upload'&&keys().includes(doc)){
        if(offline())throw Error('أعد الاتصال قبل إضافة مستند.');
        save({docs:{...draft.docs,[doc]:crypto.randomUUID()},consent:null});return render();
      }
      if(a==='to-review'&&ready())return next('review');
      if(a==='back-details')return next('details');
      if(a==='back-documents')return next('documents');
      if(a==='submit'){
        current();
        if(offline() || !ready() || !agreed())return render(true);
        save({status:'pending',step:'review'});goto('pending');
      }
    }catch(err){problem(err);}
  });
  tools?.addEventListener('click',e=>{
    const el=e.target.closest('button');
    if(!el || !valid() || window!==parent || p.get('embedded')==='1')return;
    try{
      const {simulate,value}=el.dataset;
      if(offline())throw Error('أعد الاتصال قبل متابعة المحاكاة.');
      if(canManage){
        catalog.review(person,role,value,simulate);notice='';render(true);return;
      }
      if(draft.status!=='pending')return;
      current();
      if(simulate==='approve'&&(!ready()||!agreed()))throw Error('تغيّر إصدار الشروط. اطلب تصحيح الطلب أولًا.');
      save({status:simulate==='approve'?'approved':'rejected'});goto(draft.status);
    }catch(err){problem(err);}
  });
  document.addEventListener('spary:rolechange',e=>{
    if(e.detail?.role!==person || canManage&&!e.detail.capabilities?.includes(role))location.reload();
  });
  for(const name of ['online','offline'])window.addEventListener(name,()=>render());
  window.addEventListener('pageshow',e=>{if(e.persisted)location.reload();});
  window.addEventListener('focus',()=>{
    try{if(valid()&&!locked()&&version()!==revision){current();render();}}catch{}
  });
  render();
};
