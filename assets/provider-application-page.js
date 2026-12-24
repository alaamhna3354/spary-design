(() => {
  const app = document.querySelector('#provider-application-app');
  if (!app) return;

  const params = new URLSearchParams(location.search);
  const requestedState = params.get('persona')==='guest'?'guest':params.get('state') || 'default';
  const validStates = ['default', 'submitted', 'active', 'loading', 'offline', 'error', 'guest','rejected'];
  let state = validStates.includes(requestedState) ? requestedState : 'default';
  let step = Math.min(3, Math.max(1, Number(params.get('step') || (params.get('service') ? 2 : params.get('review') ? 3 : 1))));
  let announcement = '';
  let toastTimer;

  const icon = (name, className = 'provider-icon') => {
    const paths = {
      back: '<path d="M9 5l7 7-7 7"/>',
      check: '<path d="m5 12 4.2 4.2L19 6.5"/>',
      image: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="8" cy="9" r="1.3"/><path d="m4 17 4.7-4.5 3.4 3 2.3-2.1L20 18"/>',
      pin: '<path d="M12 21s6-5.2 6-11a6 6 0 1 0-12 0c0 5.8 6 11 6 11Z"/><circle cx="12" cy="10" r="2"/>',
      shield: '<path d="M12 3 20 6v5c0 5-3.2 8.3-8 10-4.8-1.7-8-5-8-10V6l8-3Z"/><path d="m8.5 12 2.2 2.2 4.8-4.8"/>',
      info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>',
      alert: '<path d="M12 4 21 20H3L12 4Z"/><path d="M12 9v4M12 17h.01"/>',
      wifi: '<path d="M3 8a14 14 0 0 1 18 0M6 12a9.5 9.5 0 0 1 12 0M9.5 16a5 5 0 0 1 5 0M12 20h.01"/><path d="M4 4 20 20"/>',
      lock: '<rect x="4" y="10" width="16" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>',
      arrow: '<path d="M15 5l-7 7 7 7"/>',
      draft: '<path d="m4 16 8.8-8.8 4 4L8 20H4v-4Z"/><path d="m14.5 6.5 1.4-1.4a2 2 0 0 1 2.8 0l.2.2a2 2 0 0 1 0 2.8l-1.1 1.1"/>',
      phone: '<path d="M6.5 3.5 9 3l2 4-2 1.6c1 2.1 2.3 3.4 4.4 4.4L15 11l4 2 .5 2.5c.2 1.1-.5 2.2-1.6 2.6-1.4.5-3.1-.1-4.7-1.1a16.2 16.2 0 0 1-6.2-6.2C6 9.2 5.4 7.5 5.9 6.1c.4-1.1 1.5-1.8 2.6-1.6"/>'
    };
    return `<svg class="${className}" viewBox="0 0 24 24" aria-hidden="true">${paths[name] || paths.info}</svg>`;
  };



  const topbar = () => `<header class="provider-topbar">
    <button class="provider-icon-button provider-topbar__back" type="button" data-action="back" aria-label="رجوع">${icon('back')}</button>
    <h1 class="provider-topbar__title">${management?'إدارة الاشتراك':'طلب صفة مزوّد خدمة'}</h1>
    <span class="provider-topbar__spacer" aria-hidden="true"></span>
  </header>`;

  const progress = () => {
    const labels = ['بيانات النشاط', 'الخدمة والموقع', 'المراجعة'];
    return `<ol class="provider-progress" aria-label="خطوات طلب صفة مزود خدمة">
      ${labels.map((label, index) => {
        const n = index + 1;
        const complete = n < step;
        const active = n === step;
        return `<li><button type="button" data-step="${n}" aria-current="${active ? 'step' : 'false'}"><span class="provider-progress__bar provider-progress__bar--${complete ? 'complete' : active ? 'active' : 'idle'}"></span><span class="provider-progress__label${active ? ' provider-progress__label--active' : ''}">${label}</span></button></li>`;
      }).join('')}
    </ol>`;
  };

  const escape=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const options=(values,current)=>values.map(name=>`<option${name===current?' selected':''}>${escape(name)}</option>`).join('');
  const store=window.providerListings;
  const {types,areas,governorates}=serviceDirectory;
  const provider=store.eligible();
  const blocked=['unauthorized','permission','forbidden','suspended','blocked','locked','denied'].includes(requestedState);
  const management=['provider','listing'].includes(params.get('from')) || ['active','ending','grace','expired'].includes(requestedState);
  const fields={title:'name',info:'about',type:'service',gov:'governorate',area:'area',location:'location',note:'note'};
  const data={title:'',image:'',info:'',type:'',gov:'',area:'',location:'',note:''};
  let saved=null,loadingImage=false;
  if (state!=='guest' && !blocked) {
    try {
      saved=store.profile();
      if (saved) {
        Object.assign(data,saved.data);
        if (!params.has('step') && !params.has('review') && !params.has('service')) step=saved.step;
        if (state==='default' && saved.status==='submitted') state='submitted';
      } else if (state==='submitted') state='default';
    } catch (error) {state='error';}
  }
  const infoRow=(label,value)=>`<div class="provider-summary__row"><span>${label}</span><b>${escape(value)||'غير محدد'}</b></div>`;
  const summary=()=>`<div class="provider-summary">
    ${data.image?`<img class="provider-review-photo" src="${escape(data.image)}" alt="صورة المحل أو الخدمة">`:infoRow('صورة المحل','لم تُضف بعد')}
    ${infoRow('الاسم',data.title)}${infoRow('النشاط',data.info)}${infoRow('الخدمة',data.type)}
    ${infoRow('المنطقة',data.area || data.gov)}${infoRow('الموقع الدقيق',data.location)}
    ${data.note?infoRow('تفاصيل أخرى',data.note):''}
  </div>`;
  const saveButton='<button class="provider-secondary" type="button" data-action="save">حفظ مسودة</button>';
  const formStep = () => {
    if (step===2) return `<section class="provider-panel">
      <div class="provider-panel__head"><h2>خدمتك وموقعك</h2><span class="provider-panel__meta">2 من 3</span></div>
      <div class="provider-field"><label for="provider-service">نوع الخدمة</label>
        <select id="provider-service"><option value="">اختر الخدمة</option>${options(types.map(t=>t.label),data.type)}</select></div>
      <div class="provider-field"><label for="provider-governorate">المحافظة</label>
        <select id="provider-governorate"><option value="">اختر المحافظة</option>${options(governorates,data.gov)}</select></div>
      <div class="provider-field"><label for="provider-area">المنطقة</label>
        <select id="provider-area" ${data.gov?'':'disabled'}><option value="">اختر المنطقة</option>${options(areas.filter(a=>a.gov===data.gov).map(a=>a.label),data.area)}</select></div>
      <div class="provider-field"><label for="provider-location">الموقع الدقيق (اختياري)</label><input id="provider-location" placeholder="الشارع أو أقرب معلم" value="${escape(data.location)}"></div>
      <div class="provider-actions"><button class="provider-secondary" type="button" data-action="previous">السابق</button><button class="provider-primary" type="button" data-action="next">المراجعة ${icon('arrow')}</button></div>
      ${saveButton}</section>`;
    if (step===3) return `<section class="provider-panel">
      <div class="provider-panel__head"><h2>راجع معلوماتك</h2><span class="provider-panel__meta">3 من 3</span></div>
      ${summary()}
      <aside class="provider-note provider-note--warm">${icon('shield')}<span>حفظ البيانات لا ينشر إعلانًا. يحتاج الظهور في الدليل إلى اشتراك.</span></aside>
      <div class="provider-actions"><button class="provider-secondary" type="button" data-action="previous">تعديل</button>
        <button class="provider-primary" type="button" data-action="submit">${provider?'حفظ البيانات':'تقديم الطلب'} ${icon('check')}</button></div>
      ${saveButton}</section>`;
    return `<section class="provider-panel provider-panel--form">
      <div class="provider-panel__head"><h2>عرّف نشاطك</h2><span class="provider-panel__meta">1 من 3</span></div>
      <div class="provider-field"><label for="provider-name">اسم المزوّد أو الورشة</label><input id="provider-name" value="${escape(data.title)}" placeholder="اسم نشاطك" autocomplete="organization"></div>
      <div class="provider-field"><label for="provider-image">صورة المحل أو الخدمة</label>
        <div class="provider-media"><span class="provider-media__image">${data.image?`<img src="${escape(data.image)}" alt="الصورة المختارة">`:icon('image')}</span>
          <input type="file" id="provider-image" hidden accept="image/jpeg,image/png,image/webp">
          <button class="provider-media__button" type="button" data-action="media">${data.image?'تبديل الصورة':'اختيار صورة'}</button></div></div>
      <div class="provider-field"><label for="provider-about">معلومات عن نشاطك</label><textarea id="provider-about" placeholder="الخدمات التي تقدّمها">${escape(data.info)}</textarea></div>
      <div class="provider-field"><label for="provider-note">نص إضافي (اختياري)</label><textarea id="provider-note" placeholder="أوقات العمل أو تفاصيل أخرى">${escape(data.note)}</textarea></div>
      <div class="provider-actions">${saveButton}<button class="provider-primary" type="button" data-action="next">متابعة ${icon('arrow')}</button></div>
    </section>`;
  };
  const subscription=()=>{
    if (!provider || !store.eligible()) return `<main class="provider-content"><h2>المساحة للمزوّد المقبول فقط</h2><button class="provider-secondary" data-action="account">العودة لحسابي</button></main>`;
    try {
      const plan=store.plan();
      return `<main class="provider-content"><section class="provider-panel">
        <h2>اشتراك الظهور</h2><div class="provider-summary">${infoRow('الحالة',plan.label)}${infoRow('المهلة بالأيام',plan.graceDays)}</div>
        <p>${plan.note}</p>
        <p>يُدفع الاشتراك لصاحب المنصة مباشرةً نقدًا أو بتحويل. تُفعّل الإدارة التجديد بعد التحقق من الدفع.</p>
        <button type="button" class="provider-primary" data-action="space">العودة لمساحة المزوّد</button>
        ${plan.state==='active'?'':`<details class="provider-renew"><summary>محاكاة تفعيل الإدارة</summary>
          <p>للمعاينة فقط. تُمثّل إضافة 21 يومًا بعد تأكيد الإدارة، دون دفع أو تغيير اشتراك حقيقي.</p>
          <button class="provider-secondary" type="button" data-action="renew">محاكاة التجديد</button></details>`}
      </section></main>`;
    } catch {return '<main class="provider-content"><h2>تعذّر التحقق من الاشتراك</h2><button class="provider-secondary" data-action="space">العودة لمساحة المزوّد</button></main>';}
  };
  const runtimePanel = data => `<main class="provider-content"><section class="provider-state-panel provider-state-panel--${data.tone}" role="${data.tone === 'error' ? 'alert' : 'status'}" aria-labelledby="provider-state-title"><span class="provider-state-icon">${icon(data.icon)}</span><h2 id="provider-state-title">${data.title}</h2><p>${data.copy}</p><div class="provider-state-panel__meta">${data.meta}</div><div class="provider-state-panel__actions"><button class="provider-primary" type="button" data-action="${data.action}">${data.primary}</button><button class="provider-secondary" type="button" data-action="${data.secondaryAction}">${data.secondary}</button></div></section></main>`;

  const content = () => `<main class="provider-content">
    <div class="provider-intro"><h2>عرّف الزبون بخدمتك</h2><p>أضف صورة المحل ومعلومات نشاطك. لا نطلب أوراقًا.</p></div>
    ${progress()}
    ${formStep()}
  </main>`;

  const render = () => {
    const stateData = {
      rejected: { tone:'error', icon:'alert', title:'راجع طلب مزوّد الخدمة', copy:'راجع نوع الخدمة والمنطقة ثم عدّل طلبك.', meta:'يمكنك تعديل بيانات الطلب ومراجعته قبل إرساله مجددًا.', primary:'تعديل الطلب',action:'revise',secondary:'العودة لحسابي',secondaryAction:'account' },
      submitted: { tone:'good',icon:'check',title:provider?'حُفظت بيانات النشاط':'حُفظ طلبك للمراجعة',copy:provider?'يمكنك إنشاء إعلان باستخدام بيانات نشاطك.':'يبقى الطلب محفوظًا في هذا التبويب دون تفعيل الصفة أو نشر إعلان.',meta:summary(),primary:provider?'إنشاء إعلان':'مراجعة الطلب',action:provider?'listing':'revise',secondary:'العودة لحسابي',secondaryAction:'account' },
      offline: { tone: 'warm', icon: 'wifi', title: 'أنت غير متصل الآن', copy: 'لم نرسل الطلب. يمكنك استئناف مسودتك المحفوظة بعد عودة الاتصال.', meta: 'لا نعرض نجاحًا قبل تأكيد الحفظ من المصدر.', primary: 'إعادة المحاولة', action: 'retry', secondary: 'العودة لحسابي', secondaryAction: 'account' },
      error: { tone: 'error', icon: 'alert', title: 'تعذّر حفظ بياناتك', copy: 'حدث خلل مؤقت ولم نرسل الطلب. راجع الاتصال وحاول مرة ثانية.', meta: 'المسودة الحالية لا تُحذف بسبب الخطأ.', primary: 'إعادة المحاولة', action: 'retry', secondary: 'العودة لحسابي', secondaryAction: 'account' },
      guest: { tone: 'info', icon: 'lock', title: 'سجّل دخولك أولًا', copy: 'طلب صفة مزود خدمة يضاف إلى حسابك الحالي، لذلك نحتاج رقم هاتفك قبل حفظ البيانات.', meta: 'لن نطلب أوراقًا؛ تسجيل الدخول هو بوابة الحساب فقط.', primary: 'تسجيل الدخول', action: 'login', secondary: 'العودة للرئيسية', secondaryAction: 'home' }
    };

    if (state === 'loading') {
      app.innerHTML = `<div class="provider-shell"><header class="provider-topbar"><span></span><h1 class="provider-topbar__title">طلب صفة مزوّد خدمة</h1><span></span></header><main class="provider-skeleton" aria-busy="true" aria-label="جارٍ تحميل الطلب"><span class="provider-skeleton__line provider-skeleton__line--short"></span><span class="provider-skeleton__line"></span><span class="provider-skeleton__hero"></span><span class="provider-skeleton__row"></span><span class="provider-skeleton__row"></span></main></div>`;
      return;
    }
    if (blocked) {
      app.innerHTML=`<div class="provider-shell provider-shell--child">${topbar()}<main class="provider-content"><h2>تعذّر الوصول إلى هذه الصفحة</h2><button class="provider-secondary" data-action="account">العودة لحسابي</button></main></div>`;
      return;
    }
    if (management && !['guest','error','offline'].includes(state)) {
      app.innerHTML=`<div class="provider-shell provider-shell--child">${topbar()}${subscription()}</div>`;
      return;
    }
    if (stateData[state]) {
      app.innerHTML = `<div class="provider-shell provider-shell--child">${topbar()}${runtimePanel(stateData[state])}<p class="provider-sr-only" aria-live="polite">${announcement}</p></div>`;
      return;
    }
    app.innerHTML = `<div class="provider-shell provider-shell--child">${topbar()}${content()}<p class="provider-sr-only" aria-live="polite">${announcement}</p></div>`;
  };

  const route=path=>window.location.assign(SparyRoleContext.link(path));
  function say(message,failed=false) {
    clearTimeout(toastTimer);
    app.querySelector('.provider-toast')?.remove();
    const box=document.createElement('div');
    box.className='provider-toast';
    box.role=failed?'alert':'status';
    box.textContent=message;
    app.querySelector('.provider-shell').append(box);
    toastTimer=setTimeout(()=>box.remove(),3600);
  }
  function show(n,target='') {
    step=n;
    state='default';
    render();
    const node=app.querySelector(target || '[data-step="'+n+'"]');
    node?.focus({preventScroll:true});
    node?.scrollIntoView({block:'nearest'});
  }
  const collect=()=>{
    for (const [k,name] of Object.entries(fields)) {
      const field=app.querySelector('#provider-'+name);
      if (field) data[k]=field.value;
    }
  };
  app.addEventListener('change',async event=>{
    const el=event.target;
    if (el.id==='provider-governorate' || el.id==='provider-area') {
      collect();
      if (el.id==='provider-governorate') {
        data.area='';
        show(2,'#provider-governorate');
      }
      data.location='';
      app.querySelector('#provider-location').value='';
    }
    if (el.id!=='provider-image' || !el.files[0]) return;
    loadingImage=true;
    try {
      const src=await store.photo(el.files[0]);
      collect();
      data.image=src;
      show(1,'[data-action=media]');
    } catch {say('تعذّر فتح الصورة. اختر صورة أخرى.',true);}
    finally { loadingImage=false; }
  });
  function persist(submit) {
    if (submit) {
      const missing = !data.title.trim()?'title':!data.image?'image':!data.info.trim()?'info':
        !types.some(t=>t.label===data.type)?'type':!governorates.includes(data.gov)?'gov':
        !areas.some(a=>a.gov===data.gov && a.label===data.area)?'area':'';
      if (missing) {
        const selector=missing==='image'?'[data-action=media]':'#provider-'+fields[missing];
        show(['title','image','info'].includes(missing)?1:2,selector);
        const field=app.querySelector(selector);
        field.setAttribute('aria-invalid','true');
        field.scrollIntoView({block:'center'});
        return say(missing==='image'?'اختر صورة للمحل أو الخدمة.':'أكمل الحقل المحدّد قبل المتابعة.',true);
      }
    }
    try {
      store.saveProfile(data,submit?'submitted':'draft',step);
      if (!submit) return say('حُفظت المسودة في هذا التبويب حتى إغلاقه.');
      state='submitted';
      const url=new URL(location.href);
      url.searchParams.delete('state');
      history.replaceState(history.state,'',url);
      render();
      app.scrollTop=0;
    } catch (error) { say(error.message,true); }
  }
  app.addEventListener('click',event=>{
    const button=event.target.closest('button');
    if (!button) return;
    if (loadingImage) return say('انتظر اكتمال تحميل الصورة.');
    collect();
    if (button.dataset.step) return show(Number(button.dataset.step));
    switch(button.dataset.action) {
      case 'revise': return show(1);
      case 'next': return show(Math.min(3,step+1));
      case 'previous': return show(Math.max(1,step-1));
      case 'submit': return persist(true);
      case 'save': return persist(false);
      case 'media': return app.querySelector('#provider-image').click();
      case 'retry': {
        if (!navigator.onLine) return say('تحقّق من الاتصال أولًا.');
        const url=new URL(location.href);
        url.searchParams.delete('state');
        return location.replace(url);
      }
      case 'renew':
        try { store.renew();render();say('حُدّث اشتراك المعاينة. بقيت الإعلانات المخفية يدويًا مخفية.'); }
        catch(error){say(error.message,true);}
        return;
      case 'listing': return route('../PRO-03-provider-listing/index.html?mode=new');
      case 'space': return route('../PRO-02-provider-space/index.html');
      case 'login': return authJourney.start('provider');
      case 'home': return route('../../index.html');
      case 'back': if (params.get('from')) return history.back();
      case 'account': return route('../SH-05-account/index.html?state=logged');
    }
  });
  if (management) {
    window.addEventListener('provider-visibility-changed',render);
    window.addEventListener('pageshow',event=>{if(event.persisted)render();});
  }
  render();
})();
