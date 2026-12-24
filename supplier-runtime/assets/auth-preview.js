'use strict';

// HTML review only. No SMS, account lookup or session is issued here.
// The three sends / hour, five-minute validity and 15-minute lock model SEC-1.
// 42 seconds is the original preview's retry interval, not a server setting.
window.authPreview=(()=>{
 const hour=3600000,validFor=300000,wait=42000,lockFor=900000;
 const states=['phone','phone-filled','phone-invalid','phone-loading','phone-error','phone-offline',
   'otp','otp-loading','otp-resend','otp-resend-error','otp-error','otp-expired','otp-rate-limit','otp-offline','locked','success'];
 const state=value=>states.includes(value)?value:'phone';
 const digits=s=>s.replace(/[٠-٩۰-۹]/g,c=>String(c.charCodeAt(0)%16));
 const normalize=s=>{
   const n=digits(s).replace(/[\s.()\-\u200e\u200f]/g,'').replace(/^(?:\+|00)?962/,'');
   return /^7\d{8}$/.test(n)?'0'+n:n;
 };
 const valid=s=>/^07\d{8}$/.test(normalize(s));
 const duration=ms=>{
   const sec=Math.max(0,Math.ceil(ms/1000));
   return [Math.floor(sec/60),sec%60].map(n=>String(n).padStart(2,'0')).join(':');
 };
 const key=s=>{
   // Avoid copying phone numbers into storage or links.
   let k=0;
   for(const c of s)k=(Math.imul(k,31)+c.charCodeAt(0))>>>0;
   return 'spary-preview-auth:'+k.toString(36);
 };
 let fixture='',verified=false,started=false,finished=false,message='',notice='',timer,busy,dialog;
 const local=new Map();
 function record(){
   const item=key(fixture+':'+normalize(S.phone));
   let data;
   try{data=JSON.parse(sessionStorage.getItem(item));}catch{}
   data=data||local.get(item)||{sends:[],attempts:0,lock:0,last:0,index:0};
   const now=Date.now();
   if(data.lock && data.lock<=now){data.attempts=0;data.lock=0;data.last=0;}
   data.sends=data.sends.filter(x=>x+hour>now);
   const persist=()=>{
     local.set(item,data);
     try{sessionStorage.setItem(item,JSON.stringify(data));}catch{}
   };
   const quota=data.sends.length>=3 ? data.sends[0]+hour-now:0;
   const left=data.last ? Math.max(0,data.last+validFor-now):0;
   const delay=data.last ? Math.max(0,data.last+wait-now):0;
   return {data,persist,quota,left,delay,lock:Math.max(0,data.lock-now),code:String(123456+data.index)};
 }
 function seed(){
   started=true;
   if(!external()&&!S.afterLogin&&authJourney.context().target==='home'){
     const destination=previewParams.get('resume');
     authJourney.setTarget(['export-data','sessions'].includes(destination)?destination:'account');
   }
   const example=S.authState=state(S.authState);
   if(example==='phone')return;
   fixture=example;
   S.phone=example==='phone-invalid'?'079000014':'0790000142';
   if(example==='phone-invalid')message='رقم الموبايل غير مكتمل. أدخل 10 أرقام تبدأ بـ 07.';
   if(example==='phone-error')message='تعذّر إرسال الرمز. حاول مرة أخرى.';
   if(example==='phone-offline'||example==='otp-offline')message='تعذّر الاتصال. تحقق من الإنترنت وأعد المحاولة.';
   if(example.startsWith('phone')||example==='success')return;
   const {data,persist}=record();
   if(!data.example){
     const now=Date.now();
     data.example=true;
     data.last=now-({'otp-expired':validFor,'otp-offline':wait,'otp-resend-error':wait}[example]||0);
     data.index=example==='otp-rate-limit'?2:example==='otp-resend'?1:0;
     data.sends=Array.from({length:data.index+1},(_,i)=>data.last-(data.index-i)*wait);
     if(example==='otp-error')data.attempts=1;
     if(example==='locked'){data.lock=now+lockFor;data.last=0;}
     persist();
   }
   if(example==='otp-resend')notice='تم تجديد الرمز في المعاينة. استخدم أحدث رمز.';
   if(example==='otp-resend-error')message='تعذّرت إعادة الإرسال. حاول مرة أخرى.';
   if(example==='otp-error')message='الرمز غير صحيح. راجع الأرقام وأعد المحاولة.';
 }
 function begin(target){
   clearTimeout(busy);clearTimeout(timer);
   started=verified=finished=false;
   fixture=message=notice='';
   S.phone='';S.authState='phone';S.afterLogin=target;
   authJourney.setTarget(target);
 }
 const external=()=>!S.afterLogin && previewScreen==='auth' && (previewParams.has('journey')||previewParams.has('returnTo'));
 const dest=()=>authJourney.context().label;
 const button=(act,txt,cls='auth-link')=>`<button type="button" class="${cls}" data-action="auth-${act}">${txt}</button>`;
 function top(tag){
   return `<header class="auth-top">
    <button class="auth-back" data-action="auth-back" aria-label="رجوع">${ic('back',19)}</button>
    <div class="auth-brand">${mark(26)}<span>Spary</span></div>
    <span class="auth-step-pill">${tag}</span>
   </header>`;
 }
 function render(){
   if(!started)seed();
   const info=record(),phone=esc(S.phone);
   const consent=authJourney.needsConsent();
   const target=esc(dest());
   const direct=authJourney.context().target==='account'&&!external()&&!S.afterLogin;
   const title=direct?'متابعة إلى Spary':'متابعة إلى '+target;
   if(S.authState==='success'||verified){
     const need=verified && consent;
     return `<div class="auth-flow auth-flow--success">
       ${top(need?'الموافقة':'اكتمل')}
       <div class="auth-success-card" role="status">
         <div class="auth-success-badge">${ic(need?'shield':'check',36)}</div>
         <h1>${need?'تأكدنا من رقمك':'أهلاً بك في Spary!'}</h1>
         <p>${!verified?'مثال لشاشة النجاح فقط. جرّب الدخول برقم المعاينة للمتابعة.':need?'راجع الشروط والخصوصية ووافق عليهما لإكمال الدخول إلى '+target+'.':'تم تسجيل الدخول. يمكنك الآن المتابعة إلى '+(direct?'حسابك':target)+'.'}</p>
         <div class="auth-success-details"><span>${ic('phone',15)}رقم الحساب</span><b dir="ltr">${phone}</b></div>
         ${button('continue',(!verified?'تجربة تسجيل الدخول':need?'مراجعة الشروط والخصوصية':title)+' '+ic('chev',17),'primary auth-submit')}
       </div>
     </div>`;
   }
   if(S.authState==='locked' && info.lock){
     return `<div class="auth-flow auth-flow--locked">${top('حماية الحساب')}
       <main class="auth-main">
        <div class="auth-state-panel auth-state-panel--locked" role="alert">
         <div class="auth-state-icon">${ic('shield',32)}</div>
         <h1>توقّف الدخول مؤقتًا</h1>
         <p>خمس محاولات غير صحيحة للرقم <b dir="ltr">${phone}</b>. انتظر 15 دقيقة قبل طلب رمز جديد.</p>
         <div class="auth-locked-timer">${ic('clock',15)} الوقت المتبقي <b dir="ltr" data-auth-clock>${duration(info.lock)}</b></div>
        </div>
        ${button('back','الرجوع إلى رقم الموبايل','secondary auth-submit')}
       </main></div>`;
   }
   if(S.authState==='locked')S.authState='phone';
   const otp=S.authState.startsWith('otp');
   const expired=otp&&!info.left,loading=S.authState.endsWith('-loading');
   const alert=`<div class="auth-error" role="alert" id="auth-error" ${!message||expired?'hidden':''}>${esc(message)}</div>
     ${notice&&!expired?`<div class="auth-helper" role="status">${esc(notice)}</div>`:''}
     <div class="auth-error" id="auth-block" role="status" aria-live="off" hidden></div>`;
   const submit=`<button class="primary auth-submit" type="submit" disabled>${loading?'<span class="button-spinner" aria-hidden="true"></span>'+(otp?'جارٍ التحقق…':'جارٍ الإرسال…'):otp?'تأكيد الدخول '+ic('check',17):'<span data-auth-send>إرسال رمز الدخول</span>'+ic('chev',17)}</button>`;
   return `<div class="auth-flow ${otp?'auth-flow--otp':''}">
    ${top('الخطوة '+(otp?'2':'1')+' من 2')}
    <section class="auth-hero-banner">
      <div class="auth-hero-watermark">${mark(140)}</div>
      <div class="auth-hero-content">
        <span class="auth-hero-tag">${otp?'تأكيد الهوية':'تسجيل الدخول'}</span>
        <h1>${otp?'رمز التحقق':'الدخول برقم الموبايل'}</h1>
        <p>${direct?(otp?'أدخل آخر رمز وصلك برسالة نصية.':'استخدم رقم موبايلك للدخول من دون كلمة مرور.'):'بعد الدخول ستعود إلى <b>'+target+'</b>.'}</p>
      </div>
    </section>
    ${authProgress(otp?2:1)}
    <main class="auth-main">
      ${otp?`<form id="auth-otp-form" class="auth-form auth-form--otp" novalidate>
       <div class="auth-phone-tag">
        <span class="auth-phone-tag__num" dir="ltr">${phone}</span>
        <button type="button" class="auth-phone-tag__edit" data-action="auth-back" aria-label="تعديل رقم الموبايل">${ic('pen',14)}تعديل</button>
       </div>
       ${expired?`<div class="auth-error" role="alert">${ic('clock',16)}انتهت صلاحية الرمز. اطلب رمزًا جديدًا لمتابعة الدخول.</div>`:`
       <label class="auth-field-label" for="auth-otp">رمز التحقق (6 أرقام)</label>
       <div class="auth-otp-wrapper ${S.authState==='otp-error'?'has-error':''}">
        <div class="auth-otp-input">
         <input id="auth-otp" inputmode="numeric" dir="ltr" autocomplete="one-time-code" placeholder="••••••" aria-describedby="auth-error auth-block auth-otp-help" ${loading?'disabled':''} required>
        </div>
       </div>`}
       ${alert}
       ${expired?'':`<div class="auth-helper-pill" id="auth-otp-help">${ic('info',14)}<span>رمز المعاينة <b dir="ltr">${info.code}</b> · لا تُرسل رسالة فعلية</span></div>
       <div class="auth-timer">${ic('clock',15)}ينتهي الرمز خلال <b dir="ltr" data-auth-clock>${duration(info.left)}</b></div>${submit}`}
       <div class="auth-otp-meta">
         <span class="auth-timer" data-auth-delay></span>
         ${button('resend',ic('ret',15)+'إعادة إرسال الرمز',expired?'primary auth-submit':'auth-link')}
       </div>
      </form>`:`<form id="auth-phone-form" class="auth-form auth-form--phone" novalidate>
       <label class="auth-field-label" for="auth-phone">رقم الموبايل</label>
       <div class="auth-phone-input-group ${S.authState==='phone-invalid'?'has-error':''}">
        <div class="auth-country-code" dir="rtl">الأردن</div>
        <input id="auth-phone" value="${phone}" type="tel" inputmode="tel" dir="ltr" placeholder="07 9XXX XXXX" maxlength="24" autocomplete="tel-national" aria-describedby="auth-error auth-block auth-phone-help" ${loading?'disabled':''} required>
       </div>
       ${alert}
       <p id="auth-phone-help" class="auth-helper">${ic('info',15)}<span>ابدأ بـ <bdi dir="ltr">07</bdi> أو <bdi dir="ltr">+962 7</bdi>. لا تُرسل رسالة فعلية في المعاينة.</span></p>
       ${submit}
       <div class="auth-legal-box">${button('terms','شروط الاستخدام')}${button('privacy','سياسة الخصوصية')}</div>
       ${consent?`<p class="auth-helper">${ic('shield',16)}${authJourney.context().kind==='updated'?'تغيّرت الوثائق. سنطلب موافقتك مجدّدًا بعد التحقق.':'سنطلب موافقتك على الشروط والخصوصية بعد التحقق.'}</p>`:''}
      </form>`}
    </main>
   </div>`;
 }

 function change(next,error='',hint=''){
   clearTimeout(busy);
   S.authState=next;message=error;notice=hint;
   paint();
 }
 function focus(){
   const control=$('.auth-flow [data-action=auth-continue],.auth-state-panel + button,.auth-flow input:not(:disabled),.auth-flow [data-action=auth-resend]:not(:disabled)');
   if(control)control.focus({preventScroll:true});
 }
 function sync(){
   clearTimeout(timer);
   if(S.page!=='auth'||!$('.auth-flow')||finished)return;
   const locked=S.authState==='locked';
   const otp=S.authState.startsWith('otp');
   const {lock,left,delay,quota}=record();
   if(locked&&!lock)return change('phone','','انتهت مدة القفل. يمكنك طلب رمز جديد.');
   if(otp&&lock)return change('locked');
   const clock=$('[data-auth-clock]');
   if(clock)clock.textContent=duration(locked?lock:left);
   if(locked){timer=setTimeout(sync,1000);return;}
   if(S.authState==='success')return;
   if(otp&&!left&&$('#auth-otp'))return change('otp-expired');
   const input=$('.auth-form input'),send=$('[data-auth-send]');
   const submit=$('.auth-form button[type=submit]');
   const loading=S.authState.endsWith('-loading');
   const again=$('[data-action=auth-resend]');
   const block=$('#auth-block');
   const validPhone=valid(S.phone);
   const reuse=left>0&&(delay>0||quota>0);
   if(send)send.textContent=reuse?'إدخال الرمز السابق':'إرسال رمز الدخول';
   if(submit)submit.disabled=loading||!navigator.onLine||lock>0||
      (otp?!left||input.value.length!==6:!validPhone||(!reuse&&quota>0));
   if(again){
     again.disabled=loading||!navigator.onLine||delay>0||quota>0;
     const waitText=$('[data-auth-delay]');
     waitText.textContent=delay&&!quota?'متاح بعد '+duration(delay):'';
     waitText.hidden=!waitText.textContent;
   }
   if(block){
     const text=!navigator.onLine?'انقطع الاتصال. أعد المحاولة عند عودته.':
       lock?'الدخول لهذا الرقم متوقف بعد خمس محاولات. تبقّى '+duration(lock):
       quota?'بلغت حدّ 3 رسائل في ساعة. يمكنك طلب رمز آخر بعد '+duration(quota)+'.':'';
     if(block.textContent!==text)block.textContent=text;
     block.hidden=!text;
   }
   if(lock||left||quota)timer=setTimeout(sync,1000);
 }
 function mounted(){
   sync();
   if(S.page==='auth'&&!dialog)focus();
 }
 function input(field){
   if(field.id!=='auth-phone'&&field.id!=='auth-otp')return;
   const otp=field.id==='auth-otp';
   const value=otp?digits(field.value).replace(/\D/g,'').slice(0,6):digits(field.value);
   if(field.value!==value)field.value=value;
   if(!otp)S.phone=value;
   field.closest('.has-error')?.classList.remove('has-error');
   message=notice='';
   if($('#auth-error'))$('#auth-error').hidden=true;
   sync();
 }
 function send(resend){
   if(S.page!=='auth'||!navigator.onLine||!valid(S.phone)||S.authState.endsWith('-loading'))return;
   S.phone=normalize(S.phone);
   const info=record();
   if(info.lock)return change('locked');
   if(info.delay||info.quota){
     if(!resend&&info.left)return change('otp','','استخدم أحدث رمز. لم تطلب رسالة جديدة.');
     return sync();
   }
   change('phone-loading');
   busy=setTimeout(()=>{
     if(S.page!=='auth'||S.authState!=='phone-loading')return;
     if(!navigator.onLine)return change(resend?'otp-offline':'phone-offline');
     const {data,persist,delay,lock,quota}=record();
     if(lock)return change('locked');
     if(delay||quota)return change(resend?'otp':'phone');
     data.index=data.sends.length?(data.index+1)%10:0;
     data.last=Date.now();data.sends.push(data.last);persist();
     change(resend?'otp-resend':'otp','',resend?'تم تجديد الرمز في المعاينة. استخدم أحدث رمز.':'');
   },340);
 }
 function verify(){
   const code=$('#auth-otp')?.value;
   if(!navigator.onLine||S.authState.endsWith('-loading')||!/^\d{6}$/.test(code))return sync();
   const info=record();
   if(info.lock||!info.left)return sync();
   if(info.code!==code){
     info.data.attempts++;
     if(info.data.attempts>=5){
       info.data.lock=Date.now()+lockFor;info.data.last=0;info.persist();
       return change('locked');
     }
     info.persist();
     return change('otp-error','الرمز غير صحيح. المحاولات المتبقية قبل القفل '+(5-info.data.attempts)+'.');
   }
   change('otp-loading');
   busy=setTimeout(async()=>{
     if(S.page!=='auth'||S.authState!=='otp-loading')return;
     try{await authJourney.identify(S.phone);}
     catch{return change('otp-error','تعذّرت قراءة الحساب. تحقق من التخزين وأعد المحاولة.');}
     if(S.page!=='auth'||S.authState!=='otp-loading')return;
     if(!navigator.onLine)return change('otp-offline');
     const current=record();
     if(current.lock)return change('locked');
     if(!current.left||current.data.last!==info.data.last)return change('otp-expired');
     current.data.attempts=0;current.data.last=0;current.persist();
     verified=true;
     change('success');
     if(authJourney.needsConsent())legal('consent');
   },350);
 }
 function submit(form){
   if(S.page!=='auth'||finished||verified||dialog)return;
   if(form.id==='auth-phone-form'&&form===$('#auth-phone-form')){
     S.phone=normalize($('#auth-phone').value);
     if(!valid(S.phone))return change('phone-invalid','رقم الموبايل غير مكتمل. أدخل 10 أرقام تبدأ بـ 07.');
     send(false);
   }else if(form.id==='auth-otp-form'&&form===$('#auth-otp-form'))verify();
 }
 function legal(view){
   if(dialog)return;
   const modal=document.createElement('dialog');
   dialog=modal;
   modal.className='auth-legal-review';
   modal.setAttribute('aria-label','الشروط والخصوصية');
   const frame=document.createElement('iframe');
   frame.title='الشروط والخصوصية';
   const url=new URL(authJourney.legalUrl(view));
   if(S.page==='account')url.searchParams.set('from','account');
   frame.src=url.href;
   const source=document.activeElement;
   function size(){
     const box=$('#screen').getBoundingClientRect();
     Object.assign(modal.style,{left:box.left+'px',top:box.top+'px',height:box.height+'px',width:box.width+'px'});
   }
   function result(e){
     if(e.source!==frame.contentWindow||(location.protocol!=='file:'&&e.origin!==location.origin)||e.data?.type!=='spary:legal-result')return;
     if(e.data.accepted && (view!=='consent'||!verified||!authJourney.receive(e.data.receipt))){
       frame.contentWindow.postMessage({type:'spary:legal-stale'},location.protocol==='file:'?'*':location.origin);
       return;
     }
     modal.close();
   }
   modal.addEventListener('close',()=>{
     window.removeEventListener('message',result);
     window.removeEventListener('resize',size);
     modal.remove();dialog=null;
     if(S.page==='account')source?.focus({preventScroll:true});
     if(S.page!=='auth')return;
     if(verified)change('success');
     else source?.focus({preventScroll:true});
   },{once:true});
   window.addEventListener('message',result);
   window.addEventListener('resize',size);
   document.body.append(modal);size();modal.append(frame);modal.showModal();frame.focus();
 }
 function exit(ok){
   if(finished)return;
   if(ok&&!verified)return;
   if(ok&&authJourney.needsConsent())return legal('consent');
   clearTimeout(timer);clearTimeout(busy);
   if(ok&&!authJourney.signIn()){
     if(!external())return toast('تعذّر فتح الحساب. تحقّق من مساحة التخزين وأعد المحاولة.');
     authJourney.cancel();return;
   }
   // Local file frames can retain separate sessionStorage caches. Notify
   // the immediate review host only after the verified sign-in committed.
   if(ok && window!==parent && location.protocol==='file:'){
     const session=window.SparyRoleContext;
     parent.postMessage({type:'spary:signed-in',persona:session.resolve(role),scope:session.namespace()},'*');
   }
   if(external()){
     if(!authJourney[ok?'finish':'cancel']())return toast('تعذّرت استعادة الوجهة. حاول مرة أخرى.');
     finished=true;
     return;
   }
   finished=true;
   const target=S.afterLogin||authJourney.context().target;
   if(ok)S.logged=true;
   if(target==='detail'&&S.afterLogin==='detail')return resumeDetailQuestion(ok);
   S.afterLogin='';
   if(!ok){
     S.phone='';
     if(S.back.length)return back();
     const guest={persona:'guest',state:'guest',role:'customer',mode:'customer'};
     for(const key of ['kind','terms','privacy']){
       const value=previewParams.get(key);
       if((key==='kind'?['new','updated','returning']:['1','2']).includes(value))guest[key]=value;
     }
     if(target==='addresses')return location.replace(window.SparyShopping.url('pages/SH-06-addresses/index.html',guest));
     if(target==='checkout')return location.replace(window.SparyShopping.url('pages/CUS-05-cart/index.html',guest));
     return go('account',{},false);
   }
   if(target==='addresses')return openAddresses(true);
   if(target==='checkout')return checkoutFromBasket();
   if(framePreview && role==='guest'){
     // Replace the login entry itself, so Back from a customer page restores
     // the account, not the old guest form, including on file:// reload.
     window.SparyShopping.retailLogin();
     location.replace(window.SparyShopping.url('index.html',{
       screen:'account',frame:1,state:'logged',persona:authJourney.context().persona,role:'customer',mode:'customer',
       resume:accountPreview.issueResume(target)
     }));
     return;
   }
   go('account',{},false);toast('أهلًا فيك');
 }
 function action(act){
   if(S.page!=='auth'||finished||dialog)return;
   if(act==='auth-back'){
     if(S.authState.startsWith('otp')||['locked','success','phone-loading'].includes(S.authState)){
       verified=false;return change('phone');
     }
     return exit(false);
   }
   if(act==='auth-resend'&&S.authState.startsWith('otp'))return send(true);
   if(act==='auth-terms'||act==='auth-privacy')return legal(act.slice(5));
   if(act==='auth-continue'){
     if(!verified){begin('account');return change('phone');}
     return exit(true);
   }
 }
 for(const evt of ['online','offline','focus','pageshow'])window.addEventListener(evt,sync);
 document.addEventListener('visibilitychange',sync);
 return {render,begin,action,submit,input,mounted,state,readDocument:view=>legal(view==='privacy'?'privacy':'terms')};
})();
