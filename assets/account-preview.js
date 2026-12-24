'use strict';

// SH-05. Session values model review states only, scoped to the current tab.
window.accountPreview=(()=>{
 const roles=window.SparyRoleContext;
 const params=new URLSearchParams(location.search);
 const business={merchant:['متجري','My store','store','MER-01-merchant-application'],
   supplier:['المورّد','Supplier','supply','SUP-01-supplier-application'],
   provider:['مزوّد الخدمة','Services','wrench','PRO-01-provider-application']};
 for(const [key,name] of [['customer-merchant-provider','زبون وتاجر ومزوّد خدمة'],['customer-merchant-supplier-provider','حساب بأربع صفات']]){
   const list=roles.capabilitiesFor(key);
   if(list.length && !PERSONA_CAPABILITIES[key]){
     PERSONA_CAPABILITIES[key]=list.slice();
     ROLES.push([key,name,'user','مساحات مقبولة في الحساب نفسه']);
   }
 }
 const read=k=>{try{return sessionStorage.getItem('spary-account:'+k);}catch{return null;}};
 const write=(k,val)=>{try{sessionStorage.setItem('spary-account:'+k,val);return true;}catch{return false;}};
 let english=params.get('lang')==='en'||(params.get('lang')!=='ar'&&read('language')==='en');
 const t=(ar,en)=>english?en:ar;
 const attr=()=>english?'lang="en" dir="ltr"':'lang="ar" dir="rtl"';
 const active=()=>S.logged && !roles.signedOut?.();
 const persona=()=>active()?carPersona():'guest';
 const loginActions=['export-data','sessions','delete-account'];
 const ltr=n=>`<bdi dir="ltr">${esc(String(n))}</bdi>`;
 const act=(action,label,cls='primary',value='')=>`<button type="button" class="${cls}" data-action="${action}" data-value="${value}">${label}</button>`;
 const close=()=>act('close-sheet',t('رجوع','Back'),'secondary');
 const bar=(...items)=>`<div class="account-buttons">${items.join('')}</div>`;
 const row=([icon,title,hint,action,style=''])=>`<button type="button" class="account-row ${style}" data-action="${action}">
  <span class="account-row-icon">${ic(icon,20)}</span><span class="account-row-copy"><b>${title}</b><small>${hint}</small></span>${ic('chev',17)}</button>`;
 const group=(title,rows)=>`<section class="account-section"><div class="account-section-head"><h2>${title}</h2></div>
  <div class="account-list">${rows.map(row).join('')}</div></section>`;
 function panel(title,body){
   sheet(title,`<div class="account-review" ${attr()}>${body}</div>`);
   const h=$('#sheet-title');h.setAttribute('dir','auto');
   $('#sheet').scrollTop=0;$('#sheet-body').scrollTop=0;
   h.tabIndex=-1;h.focus({preventScroll:true});
 }
 function hero(){
   const logged=active();
   const context=logged?`<div class="surface-page-context account-page-context account-page-context--logged">
    <span class="surface-page-context__icon account-context-avatar"><b>${roles.namespace()?ic('user',17):t('أ','A')}</b></span>
    <span class="surface-page-context__copy"><small>${t('الحساب الشخصي','Personal account')}</small><b>${roles.namespace()?t('حسابي','My account'):t('أحمد','Ahmad')}</b></span>
    <span class="account-context-status">${t('مفعّل','Active')}</span></div>`:
    act('login',`<span class="surface-page-context__icon">${ic('user',17)}</span><span class="surface-page-context__copy"><small>${t('مساحة الزبون','Guest')}</small><b>${t('الدخول برقم الموبايل','Sign in with mobile')}</b></span>${ic('chev',15)}`,'surface-page-context account-page-context');
   return `<header class="surface-page-hero surface-page-hero--profile account-page-hero" ${attr()}>
    <div class="surface-page-top"><button class="surface-top-action" data-action="back" aria-label="${t('رجوع','Back')}">${ic('back')}</button>
      <div class="surface-page-brand surface-page-brand--page-title">${mark(24)}<span>${t('حسابي','Account')}</span></div>
      <div class="surface-page-top-actions">${notificationButton(true,english)}
       <button class="surface-top-action surface-top-action--accent" data-action="cart" aria-label="${t('السلة','Cart')}">${ic('cart')}${S.cart.length?`<span class="cart-badge">${S.cart.length}</span>`:''}</button>
      </div>
    </div>
    <div class="surface-page-copy"><h1>${logged?t('حسابك على <em>Spary.</em>','Your <em>Spary</em> account'):t('كل شيء إلك، <em>بمكان واحد.</em>','All in <em>one place.</em>')}</h1>
     <p>${logged?t('كل نشاطك واضح، من طلباتك لإعداداتك.','Manage your orders, settings and privacy.'):t('تصفّح كضيف أو سجّل دخولك حتى تحفظ طلباتك وعناوينك.','Browse as a guest or sign in to save your orders and addresses.')}</p>
    </div>${context}</header>`;
 }
 const available=()=>roles.capabilitiesFor(persona());
 function roleLabel(key){
   return key==='customer'?t('زبون','Customer'):business[key]?.[english?1:0]||'';
 }
 function spaceButton(key,current){
   const actor=persona();
   const activity=key==='merchant'||key==='supplier';
   const profile=activity?businessSpace.profile(actor,key):{};
   // Only the existing public demo storefront has a cover. Application files stay private.
   const demo=activity && !roles.namespace() && !Object.keys(profile).length;
   const store=demo && key==='merchant'?TR[MY_STORE]:null;
   const name=store?.name || profile.name || (demo?'شركة الوصلة لقطع الغيار بالجملة':'');
   const area=store?.area || profile.governorate || (demo?t('عمّان','Amman'):'');
   const description=[name,area].filter(v=>typeof v==='string' && v.trim())
     .map(v=>`<bdi dir="auto">${esc(v.trim())}</bdi>`).join(' · ');
   const visual=store?'<img src="assets/stores/nash.webp" alt="">':ic(key==='customer'?'user':business[key][2],16);
   return `<button type="button" data-action="mode" data-value="${key}" aria-pressed="${key===current}">
     ${visual}<span>${roleLabel(key)}${description?`<small>${description}</small>`:''}</span></button>`;
 }
 function spaces(){
   const list=available();
   if(list.length<2)return '';
   const current=list.includes(S.activeMode)?S.activeMode:'customer';
   return `<section class="account-section"><div class="account-section-head"><h2>${t('مساحاتي','Workspaces')}</h2>
     <span>${t('الآن','Current')} · ${roleLabel(current)}</span></div>
     <div class="account-roles" role="group" aria-label="${t('تبديل الصفة','Switch role')}">${list.map(k=>spaceButton(k,current)).join('')}</div></section>`;
 }
 function rejected(){
   const k=params.get('rejected');
   if(!Object.hasOwn(business,k)||available().includes(k))return '';
   return `<div class="account-rejected"><strong>${t('لم يُقبل طلب','Application declined')} · ${roleLabel(k)}</strong>
     <p>${k==='provider'?t('راجع وصف الخدمة وبياناتها قبل إعادة التقديم.','Check your service details before resubmitting.'):t('مستند إثبات النشاط غير واضح. أرفق نسخة أوضح وأعد تقديم هذا الطلب.','The proof of activity was unclear. Attach a clearer copy and resubmit this application.')}</p>
     ${act('apply-role',t('مراجعة الطلب','Review application'),'secondary',k)}</div>`;
 }
 const exportKey=()=>'export:'+persona()+roles.namespace();
 let exportTimer;
 function job(){
   try{
     const data=JSON.parse(read(exportKey()));
     if(!data || !Number.isFinite(data.at))return null;
     return {...data,state:Date.now()<data.at+4000?'pending':data.result};
   }catch{return null;}
 }
 const stateName=k=>({pending:t('قيد التجهيز','Processing'),ready:t('النسخة جاهزة','Copy ready'),failed:t('تعذّر التجهيز','Could not prepare copy')})[k];
 function account(){
   const logged=active(),saved=logged&&myCar();
   const enName=item=>{
     const value=item?.alt?.find(v=>/^[a-z0-9 -]+$/i.test(v));
     return value?value.replace(/\b[a-z]/g,c=>c.toUpperCase()):item?.name;
   };
   const car=saved?[esc(english?[enName(makeOf(saved.mk)),enName(modelOf(saved.mk,saved.md)),saved.yr].filter(Boolean).join(' '):myCarName(saved)),saved.cc?ltr(saved.cc+' cc'):''].filter(Boolean).join(' · '):t('عيّن السيارة المفضّلة لبحث أسهل','Select a car for faster searches');
   const quick=[['box',t('طلباتي','Orders'),t('تابع حالة كل طلب','Track your orders'),'orders'],
     ['car',t('سيارتي','My car'),car,'my-car'],['pin',t('عناوين التوصيل','Delivery addresses'),t('عدّل العنوان قبل إتمام الطلب','Edit your address before checkout'),'addresses']];
   if(Object.keys(business).some(k=>!available().includes(k)))quick.push(['store',t('افتح نشاطك على Spary','Join as a business'),t('اختَر نشاطك وابدأ الطلب','Choose a business type to apply'),'join','account-row--business']);
   const state=logged&&job()?.state;
   const settings=[['globe',t('اللغة','Language'),t('العربية','English'),'language'],
     ['doc',t('شروط الاستخدام','Terms of use'),t('عرض الشروط الحالية','Read the current terms in Arabic'),'account-terms'],
     ['shield',t('سياسة الخصوصية','Privacy policy'),t('كيف نتعامل مع بياناتك','Read the policy in Arabic'),'account-privacy'],
     ['shield',t('الأمان والجلسات','Security and sessions'),t('تسجيل الخروج من كل الأجهزة','Sign out of all devices'),'sessions'],
     ['doc',t('تصدير بياناتي','Export my data'),stateName(state)||t('اطلب نسخة مقروءة من بياناتك','Request a readable copy of your data'),'export-data']];
   if(logged)settings.push(['trash',t('حذف الحساب','Delete account'),t('بعد إغلاق كل الطلبات القائمة','After all open orders are closed'),'delete-account','account-row--danger']);
   return hero()+`<div class="page-body account-page-body" ${attr()}>
    ${logged?spaces()+rejected()+group(t('وصول سريع','Quick access'),quick):''}
    ${group(t('الحساب والخصوصية','Account and privacy'),settings)}
    ${act('help',ic('help',18)+t('المساعدة والأسئلة الشائعة','Help and FAQs'),'account-help')}
    ${logged?act('logout',ic('logout',18)+t('تسجيل الخروج من هذا الجهاز','Sign out of this device'),'account-logout'):''}
    <p class="home-end account-footer">${t('كل قطعة. إلها وصلة.','Find your next part on Spary.')}</p></div>`;
 }
 function watch(){
   clearTimeout(exportTimer);
   const onAccount=S.page==='account';
   const dock=$('#dock');
   if(onAccount&&english)dock.setAttribute('dir','ltr');
   else dock.removeAttribute('dir');
   if(!onAccount)return;
   if(english){
     const names={products:'Parts',offers:'Offers',home:S.mode==='store'?'Store':'Home',services:'Services',account:'Account','merchant-supplier-market':'Suppliers','merchant-supply-market':'Market','merchant-orders':'Orders'};
     for(const btn of document.querySelectorAll('#dock [data-action]')){
       const label=names[btn.dataset.action];
       if(label)btn.querySelector('.nav-label').textContent=label;
     }
   }
   if(!active())return;
   const item=job();
   if(item?.state==='pending'){
     exportTimer=setTimeout(()=>{
       if(!active()||S.page!=='account')return;
       const hint=$('.account-row[data-action=export-data] small');
       if(hint)hint.textContent=stateName(job()?.state);
       if($('#sheet').open&&$('[data-export]'))exportPanel();
     },Math.max(20,item.at+4020-Date.now()));
   }
 }
 function exportPanel(){
   const record=job();
   const status=record?.state;
   const message={
     pending:t('طلبك لدى الإدارة. ستجد آخر حالة هنا عند العودة.','Your request is with the administrator. Check its status here.'),
     ready:t('انتهى تجهيز النسخة المقروءة من بياناتك.','Your readable data copy is ready.'),
     failed:t('تعذّر تجهيز النسخة. يمكنك إعادة المحاولة.','We could not prepare the copy. Try again.')
   }[status]||t('تجهّز الإدارة نسخة مقروءة من بيانات حسابك عند طلبها. تابع حالة طلبك هنا.','Request a readable copy of your account data from the administrator. Check progress here.');
   panel(t('تصدير بياناتي','Export my data'),`<div role="status" data-export="${status||'start'}">
   ${status?`<b>${stateName(status)}</b><small>${t('تاريخ الطلب','Requested')} · ${ltr(new Date(record.at).toLocaleString('en-GB'))}</small>`:''}
   <p>${message}</p></div>`+bar(!status||status==='failed'?act('export-request',status?t('إعادة المحاولة','Try again'):t('اطلب نسخة البيانات','Request a copy')):'',close()));
 }
 function requestExport(){
   const current=job();
   if(current&&current.state!=='failed')return exportPanel();
   if(!navigator.onLine || !write(exportKey(),JSON.stringify({at:Date.now(),result:!current&&params.get('exportState')==='failed'?'failed':'ready'}))){
     return panel(t('تعذّر الطلب','Could not request a copy'),t('تحقق من الاتصال ومساحة التخزين وأعد المحاولة.','Check your connection and storage and try again.')+bar(close()));
   }
   paint(true);exportPanel();
 }

 function hasOpen(){
   // An open receipt always takes precedence over a requested empty example.
   if(!navigator.onLine || ['offline','error'].includes(params.get('state')))return null;
   try{
     const actor=persona();
     if(retailOrders.eligible() && SparyShopping.retailScope()===actor){
       if(retailOrders.pending())return 'customer';
       const orders=retailResponse.history();
       if(orders.some(o=>!['cancelled','refused','collected'].includes(o.status)))return 'customer';
     }
     if(roles.has(actor,'merchant')||roles.has(actor,'supplier')){
       if(supplyOrders.accountHasOpen(actor))return 'supply';
       if(roles.has(actor,'merchant')&&retailResponse.accountHasOpen(actor))return 'merchant';
     }
     if(retailOrders.eligible()&&SparyShopping.retailScope()===actor&&retailResponse.history().length)return false;
   }catch{return null;}
   return params.get('orderState')!=='closed';
 }
 let deleteStep=0;
 function deletion(step){
   const open=hasOpen();
   const title=t('حذف الحساب','Delete account');
   if(open!==false){
     deleteStep=0;
     const text=open==='supply'?t('لديك طلب توريد قائم. راجع طلبات التوريد في مساحة نشاطك. لا يمكن حذف الحساب قبل إغلاق الطلب.','There is an open supply order. Check your business orders. Close this order before deleting your account.'):
        open==='merchant'?t('لديك طلب زبون قائم. راجع طلبات متجرك. لا يمكن حذف الحساب قبل إغلاق الطلب.','Your store has an open customer order. Close it before deleting your account.'):
        open?t('لديك طلب قائم. لا يمكن حذف الحساب حتى تُغلق كل الطلبات.','You have an open order. Close all orders before deleting your account.'):
        t('تعذّر التحقق من طلباتك. أعد المحاولة عند عودة الاتصال.','We could not check your orders. Reconnect and try again.');
     return panel(title,`<p role="alert">${text}</p>`+bar(open==='supply'||open==='merchant'?'':open?act('account-orders',t('عرض طلباتي','View orders')):act('delete-account',t('إعادة المحاولة','Try again')),close()));
   }
   deleteStep=step;
   const final=step===2;
   panel(title,`<p>${final?t('تأكيد أخير. سيُحذف حسابك بكل صفاته ولن تتمكن من استعادته.','Final confirmation. Your account and all its roles will be deleted permanently.'):t('ستفقد الوصول إلى حسابك وبياناتك الشخصية. تبقى سجلات الطلبات دون هويتك للمحاسبة والنزاعات.','You will lose access to your account and personal information. Anonymised order records remain for accounting and disputes.')}</p>`+
     bar(act('close-sheet',t('إلغاء','Cancel'),'secondary'),act(final?'delete-final':'delete-confirm',final?t('حذف حسابي نهائيًا','Permanently delete my account'):t('أفهم، متابعة الحذف','Continue to confirmation'),'danger-button')));
 }
 function sessions(){
   panel(t('الأمان والجلسات','Security and sessions'),`<p>${t('هل تريد تسجيل الخروج من كل الأجهزة، بما فيها هذا الجهاز؟ ستحتاج إلى تسجيل الدخول مجددًا.','Sign out of all devices, including this one? You will need to sign in again.')}</p>`+
     bar(act('logout-all',t('تسجيل الخروج من كل الأجهزة','Sign out of all devices')),act('close-sheet',t('إلغاء','Cancel'),'secondary')));
 }
 function chooseLanguage(){
   panel(t('لغة الحساب','Account language'),`<div class="account-language">${[['ar','العربية'],['en','English']].map(([key,title])=>
    `<button data-action="set-language" data-value="${key}" aria-pressed="${english===(key==='en')}"><bdi>${title}</bdi>${ic(english===(key==='en')?'check':'globe',18)}</button>`).join('')}</div>`);
 }
 function help(){
   const topics=[
    [t('كيف أتأكد من توافق القطعة؟','Does the part fit?'),t('قارن رقم القطعة وسيارتك بمعلومات الإعلان. للمستعمل يمكنك سؤال التاجر عن التوافق داخل التطبيق.','Compare the part number and your car with the listing. For used parts, ask about fit in the app.')],
    [t('كيف أقدّم شكوى؟','How can I report a problem?'),t('افتح طلباتي، ثم الطلب المعني، واختر القطعة لتقديم شكوى إلى دعم Spary.','Open Orders, select your order and the part, then contact Spary support about it.')],
    [t('كيف أرجع قطعة؟','How do I return a part?'),t('افتح القطعة من طلبك بعد التسليم وتحقق من مهلة الإرجاع. تتولى شركة التوصيل الاستلام ورد المبلغ.','Open the delivered part in your order and check its return deadline. The delivery company collects it and issues the refund.')],
    [t('كيف أتواصل مع مزوّد خدمة؟','How do I contact a service provider?'),t('استخدم الاتصال أو واتساب من دليل الخدمات.','Call or use WhatsApp from the service directory.')]
   ];
   panel(t('المساعدة','Help'),`<div class="support-grid">${topics.map(([title,text],i)=>`<details ${!i?'open':''}><summary>${title}</summary><p>${text}</p></details>`).join('')}</div>`+bar(act('account-orders',t('طلباتي','Orders'),'secondary')));
 }
 function applyRole(k){
   if(!active() || !Object.hasOwn(business,k) || available().includes(k))return;
   const extras=params.get('rejected')===k?{state:'rejected',rejected:k}:{};
   window.SparyShopping.go('pages/'+business[k][3]+'/index.html',{...customerPageParams(),...extras});
 }
 function join(){
   const keys=Object.keys(business).filter(k=>!available().includes(k));
   panel(t('افتح نشاطك على Spary','Join as a business'),`<p>${t('اختر النشاط لتقديم طلب. يبدأ ظهور نشاطك بعد موافقة الإدارة.','Choose a business type to apply. Your business becomes visible once approved.')}</p>`+
     bar(...keys.map(k=>act('apply-role',ic(business[k][2],19)+(k==='merchant'?t('تاجر قطع','Parts store'):roleLabel(k)),'secondary',k))));
 }
 function actions(action,val){
   if(action==='help'){help();return true;}
   if(S.page!=='account')return false;
   if(loginActions.includes(action)&&!active()){login(action);return true;}
   switch(action){
    case 'language':chooseLanguage();break;
    case 'account-terms':case 'account-privacy':
      authPreview.readDocument(action.slice(8));break;
    case 'set-language':
      english=val==='en';write('language',english?'en':'ar');closeSheet();paint(true);
      $('.account-row[data-action=language]')?.focus();break;
    case 'account-orders':
      closeSheet();
      if(active())window.SparyShopping.go(pageOwnerPaths.orders,{...customerPageParams(),view:'list'});
      else login('orders');
      break;
    case 'sessions':sessions();break;
    case 'export-data':exportPanel();break;
    case 'export-request':if(active())requestExport();break;
    case 'delete-account':deletion(1);break;
    case 'delete-confirm':if(active()&&deleteStep===1)deletion(2);break;
    case 'delete-final':
      if(active()&&deleteStep===2){
        if(hasOpen()!==false)deletion(1);
        else logout('deleted');
      }
      break;
    case 'logout':case 'logout-all':if(active())logout(action==='logout-all'?'all':'device');break;
    case 'apply-role':applyRole(val);break;
    case 'join':if(active())join();break;
    default:return false;
   }
   return true;
 }
 function issueResume(target){
   if(!['export-data','sessions'].includes(target))return;
   const token=crypto.randomUUID();
   if(write('resume',JSON.stringify({token,target,actor:authJourney.context().persona,scope:roles.namespace()})))return token;
 }
 function watchAccount(){
   watch();
   if(S.page!=='account'||!active())return;
   const token=params.get('resume');
   if(!token || params.getAll('resume').length!==1)return;
   try{
     const pending=JSON.parse(read('resume'));
     if(pending?.token!==token || pending.actor!==persona() || pending.scope!==roles.namespace())return;
     if(['export-data','sessions'].includes(pending.target)&&write('resume','null'))actions(pending.target);
   }catch{/* No pending account action. */}
 }
 function clearDevice(){
   if($('#sheet').open)closeSheet();
   $('#sheet-body').replaceChildren();$('#sheet-title').textContent='';
   clearTimeout(exportTimer);resetAssistant();savedFromDetail=null;
   Object.assign(S,{page:'account',nav:'account',phone:'',afterLogin:'',logged:false,store:false,
     mode:'guest',activeMode:'guest',back:[],orders:[],item:null,cart:[],cartRole:'customer',merchantOrderOverrides:{}});
   setRole('guest',true);
 }
 function logout(reason){
   if(!active())return;
   const owner=persona();
   authJourney.endAccount(owner,reason==='deleted');
   if(!roles.logout(owner)){
     return panel(t('تعذّر إنهاء الجلسة','Sign-out failed'),t('تحقق من التخزين وأعد المحاولة.','Check storage and try again.')+bar(close()));
   }
   if(window!==parent)parent.postMessage({type:'spary:logout'},location.protocol==='file:'?'*':location.origin);
   clearDevice();
   const target=new URL('index.html',location.href);
   target.search=new URLSearchParams({screen:'account',frame:'1',persona:'guest',mode:'guest',state:'guest',signedOut:reason});
   location.replace(target.href);
 }
 function onParent(){
   if(!roles.signedOut())return;
   if(activePagePreview)closePagePreview();
   clearDevice();
   // This is the outer review, not the signed-out account inside its device.
   S.nav='home';S.page='home';paint();
 }
 function attach(){
   document.addEventListener('click',event=>{
     const selected=event.target.closest('#roles [data-role]');
     if(!selected || !event.isTrusted || window!==top || framePreview)return;
     roles.review(selected.dataset.role);
   },true);
   window.addEventListener('message',event=>{
     if(event.data?.type!=='spary:logout' || event.source!==$('#page-preview-frame')?.contentWindow ||
       (location.protocol!=='file:'&&event.origin!==location.origin))return;
     if(!roles.signedOut())roles.logout(role);
     onParent();
   });
   window.addEventListener('pageshow',()=>{
     if(roles.signedOut()&&(role!=='guest'||S.logged||S.store))clearDevice();
     else if(S.logged&&roles.resolve(role)!==role)location.reload();
   });
   if(roles.signedOut()&&S.page==='account'){
     const type=params.get('signedOut');
     if(type==='deleted')toast(t('انتهت محاكاة حذف الحساب.','Account deletion preview complete.'));
     else if(type==='all'||type==='device')toast(t('تم تسجيل الخروج من المعاينة.','Signed out of this preview.'));
   }
 }
 return {hero,account,actions,watch:watchAccount,attach,issueResume};
})();
