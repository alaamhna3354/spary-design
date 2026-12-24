(() => {
  const app = document.querySelector('#system-states-app');
  if (!app) return;

  const params = new URLSearchParams(location.search);
  const system = app.dataset.system === 'runtime' ? 'runtime' : 'permissions';
  let state = params.get('state') || 'default';
  let noticeText = '';
  let stateAnnouncement = '';

  const esc = value => String(value ?? '').replace(/[&<>"']/g, character => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[character]));
  const icons = {
    back: '<svg class="system-icon" aria-hidden="true"><use href="#system-i-back"></use></svg>',
    pin: '<svg class="system-icon" aria-hidden="true"><use href="#system-i-pin"></use></svg>',
    bell: '<svg class="system-icon" aria-hidden="true"><use href="#system-i-bell"></use></svg>',
    image: '<svg class="system-icon" aria-hidden="true"><use href="#system-i-image"></use></svg>',
    shield: '<svg class="system-icon" aria-hidden="true"><use href="#system-i-shield"></use></svg>',
    user: '<svg class="system-icon" aria-hidden="true"><use href="#system-i-user"></use></svg>',
    lock: '<svg class="system-icon" aria-hidden="true"><use href="#system-i-lock"></use></svg>',
    check: '<svg class="system-icon" aria-hidden="true"><use href="#system-i-check"></use></svg>',
    alert: '<svg class="system-icon" aria-hidden="true"><use href="#system-i-alert"></use></svg>',
    retry: '<svg class="system-icon" aria-hidden="true"><use href="#system-i-retry"></use></svg>',
    wifi: '<svg class="system-icon" aria-hidden="true"><use href="#system-i-wifi"></use></svg>',
    wrench: '<svg class="system-icon" aria-hidden="true"><use href="#system-i-wrench"></use></svg>',
    inbox: '<svg class="system-icon" aria-hidden="true"><use href="#system-i-inbox"></use></svg>',
    info: '<svg class="system-icon" aria-hidden="true"><use href="#system-i-info"></use></svg>',
    chev: '<svg class="system-icon" aria-hidden="true"><use href="#system-i-chev"></use></svg>'
  };
  const sprite = `<svg width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false">
    <symbol id="system-i-back" viewBox="0 0 24 24"><path d="M5 12h14M13 6l6 6-6 6"/></symbol>
    <symbol id="system-i-pin" viewBox="0 0 24 24"><path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/></symbol>
    <symbol id="system-i-bell" viewBox="0 0 24 24"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9"/><path d="M13.7 21a2 2 0 0 1-3.4 0"/></symbol>
    <symbol id="system-i-image" viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="8" cy="9" r="1.5"/><path d="m4 17 4.5-4 3.2 3 2.3-2 6 5"/></symbol>
    <symbol id="system-i-shield" viewBox="0 0 24 24"><path d="M12 3 20 6v5c0 5-3.2 8.3-8 10-4.8-1.7-8-5-8-10V6z"/><path d="m8.5 12 2.2 2.2 4.8-4.8"/></symbol>
    <symbol id="system-i-user" viewBox="0 0 24 24"><circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/></symbol>
    <symbol id="system-i-lock" viewBox="0 0 24 24"><rect x="4" y="10" width="16" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/></symbol>
    <symbol id="system-i-check" viewBox="0 0 24 24"><path d="m5 12 4.2 4.2L19 6.5"/></symbol>
    <symbol id="system-i-alert" viewBox="0 0 24 24"><path d="M12 4 21 20H3L12 4Z"/><path d="M12 9v4M12 17h.01"/></symbol>
    <symbol id="system-i-retry" viewBox="0 0 24 24"><path d="M20 11a8 8 0 0 0-14.2-4.9L4 8M4 4v4h4M4 13a8 8 0 0 0 14.2 4.9L20 16M20 20v-4h-4"/></symbol>
    <symbol id="system-i-wifi" viewBox="0 0 24 24"><path d="M3 8a14 14 0 0 1 18 0M6 12a9.5 9.5 0 0 1 12 0M9.5 16a5 5 0 0 1 5 0M12 20h.01"/><path d="M4 4 20 20"/></symbol>
    <symbol id="system-i-wrench" viewBox="0 0 24 24"><path d="M14.5 6.5a4.5 4.5 0 0 0-5.8 5.8L4 17a2.1 2.1 0 1 0 3 3l4.7-4.7a4.5 4.5 0 0 0 5.8-5.8l-2.8 2.8-2.9-2.9z"/></symbol>
    <symbol id="system-i-inbox" viewBox="0 0 24 24"><path d="M4 5h16l2 10v4H2v-4z"/><path d="M3 15h5l1.5 2h5L16 15h5"/></symbol>
    <symbol id="system-i-info" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 10v6M12 7h.01"/></symbol>
    <symbol id="system-i-chev" viewBox="0 0 24 24"><path d="m9 5 7 7-7 7"/></symbol>
  </svg>`;

  const title = system === 'runtime' ? 'حالات التشغيل' : 'الصلاحيات والخصوصية';
  const topbar = () => `<header class="system-topbar">
    <button class="system-icon-button system-topbar__back" type="button" data-action="back" aria-label="رجوع">${icons.back}</button>
    <h2 class="system-topbar__title">${title}</h2>
    <span class="system-topbar__spacer" aria-hidden="true"></span>
  </header>`;
  const primary = (label, action, disabled = false, icon = '') => `<button class="system-primary" type="button" data-action="${action}" ${disabled ? 'disabled' : ''}>${icon ? icons[icon] : ''}${label}</button>`;
  const secondary = (label, action) => `<button class="system-secondary" type="button" data-action="${action}">${label}</button>`;
  const inlineNotice = text => noticeText ? `<div class="system-inline-notice" role="status">${icons.check}<span>${esc(text)}</span></div>` : '';

  const permissionRows = [
    { state: 'location-denied', icon: 'pin', title: 'الموقع', copy: 'لترتيب الخدمات والعناوين القريبة.', status: 'اختياري' },
    { state: 'notifications-denied', icon: 'bell', title: 'الإشعارات', copy: 'لتحديثات الطلب والتنبيهات التي تفعّلها.', status: 'قابل للتغيير' },
    { state: 'media-denied', icon: 'image', title: 'الصور والكاميرا', copy: 'لرفع صور القطع أو مستندات القبول.', status: 'عند الحاجة' }
  ];
  const targets={
    merchant:['التاجر','MER-01-merchant-application','الوثيقة المرفقة غير واضحة. استبدلها ثم أعد تقديم طلب المتجر.'],
    supplier:['المورّد','SUP-01-supplier-application','صورة المقر غير واضحة. استبدلها ثم أعد تقديم طلب التوريد.'],
    provider:['مزوّد الخدمة','PRO-01-provider-application','راجع تفاصيل إعلان الخدمة، ثم عدّل طلبك.']
  };
  const rejected=Object.hasOwn(targets,params.get('rejected'))?params.get('rejected'):'supplier';
  const [roleName,application,reason]=targets[rejected];
  const space=Object.hasOwn(targets,params.get('space'))?targets[params.get('space')][0]:'هذا الدور';
  const areas={'عمّان':['الجبيهة','ماركا','الشميساني'],'إربد':['الحي الشرقي','الحي الجنوبي'],'الزرقاء':['الزرقاء الجديدة','الرصيفة']};
  let governorate='',area='';
  const areaPicker=()=>`${topbar()}<div class="system-content">
    <section class="system-state-panel" aria-labelledby="region-title">
      <span class="system-state-icon">${icons.pin}</span>
      <h2 id="region-title">اختر منطقتك</h2><p>يبقى موقع الجهاز متوقفًا.</p>
      <label class="region-field">المحافظة<select name="governorate"><option value="">اختر المحافظة</option>
      ${Object.keys(areas).map(name=>`<option ${governorate===name?'selected':''}>${name}</option>`).join('')}</select></label>
      <label class="region-field">المنطقة<select name="area" ${governorate?'':'disabled'}><option value="">اختر المنطقة</option>
      ${(areas[governorate]||[]).map(name=>`<option ${area===name?'selected':''}>${name}</option>`).join('')}</select></label>
      <div class="system-state-panel__actions">${primary('تأكيد المنطقة','confirm-area',!area)}${secondary('رجوع','back')}</div>
    </section></div>`;
  const permissionState = {
    'location-denied': { tone:'warm', icon:'pin', title:'الموقع غير مسموح', copy:'يمكنك اختيار المحافظة والمنطقة دون مشاركة موقع جهازك.', primary:'اختيار المنطقة يدويًا', action:'resolve', secondary:'إبقاء الموقع متوقفًا' },
    'notifications-denied': { tone:'info', icon:'bell', title:'الإشعارات متوقفة', copy:'يمكنك متابعة طلباتك داخل التطبيق وتفعيل التنبيهات لاحقًا من إعدادات الجهاز.', primary:'المتابعة بدون إشعارات', action:'resolve', secondary:'العودة إلى الأذونات' },
    'media-denied': { tone:'warm', icon:'image', title:'الوصول للصور غير مسموح', copy:'أكمل الحقول المتاحة الآن. لإرفاق صورة مطلوبة، اسمح بالوصول من إعدادات الجهاز.', primary:'المتابعة بدون صور', action:'resolve', secondary:'العودة إلى الأذونات' },
    unauthorized: { tone:'error', icon:'lock', title:'سجّل الدخول للمتابعة', copy:'هذه المساحة خاصة بصاحب الحساب. يمكنك أيضًا متابعة التصفح كضيف.', primary:'تسجيل الدخول', action:'login', secondary:'متابعة التصفح' },
    'role-unavailable': { tone:'warm', icon:'user', title:'المساحة غير متاحة', copy:`تحقق من اختيار الحساب والصفة المخوّلين للوصول إلى مساحة ${space}.`, primary:'فتح حسابي', action:'account', secondary:'متابعة التصفح' },
    'account-rejected': { tone:'error', icon:'alert', title:`لم يُقبل طلب ${roleName}`, copy:reason, primary:`مراجعة طلب ${roleName}`, action:'reapply', secondary:'العودة إلى حسابي' }
  };
  const permissionPanel = key => {
    const item = permissionState[key];
    return `${topbar()}<div class="system-content">
      ${inlineNotice(noticeText)}
      <section class="system-state-panel system-state-panel--${item.tone}" role="${item.tone === 'error' ? 'alert' : 'status'}" aria-labelledby="system-state-title">
        <span class="system-state-icon">${icons[item.icon]}</span>
        <h2 id="system-state-title">${item.title}</h2>
        <p>${item.copy}</p>
        <div class="system-state-panel__actions">${primary(item.primary, item.action, false, item.action === 'login' ? 'user' : '')}${secondary(item.secondary, key==='account-rejected'?'account':['role-unavailable','unauthorized'].includes(key)?'back-home':'back-default')}</div>
      </section>
    </div>`;
  };
  const permissionsDefault = () => `${topbar()}<div class="system-content">
    ${inlineNotice(noticeText)}
    <section class="system-intro" aria-labelledby="permission-title"><h2 id="permission-title">أذونات واضحة، وبياناتك بحدود دورك.</h2><p>التصفح الأساسي لا يحتاج إذنًا. يمكنك متابعة التصفح حتى لو رفضت الوصول.</p></section>
    <section class="system-permission-list" aria-label="أذونات Spary">${permissionRows.map(item => `<button class="system-permission-row" type="button" data-action="permission" data-state="${item.state}"><span class="system-permission-row__icon">${icons[item.icon]}</span><span class="system-permission-row__copy"><b>${item.title}</b><span>${item.copy}</span></span><span class="system-permission-row__status">${item.status}</span><span class="system-permission-row__chevron">${icons.chev}</span></button>`).join('')}</section>
    <aside class="system-privacy-note">${icons.shield}<span><b>الخصوصية افتراضية.</b> الزبون لا يرى بيانات المورّد، والتاجر لا يرى رقم الزبون أو عنوانه التفصيلي خارج تدفق التوصيل المصرّح.</span></aside>
  </div>`;

  const runtimeStates = {
    default: {tone:'good',icon:'check',title:'أنت جاهز للمتابعة',copy:'يمكنك العودة إلى الرئيسية.',primary:'متابعة',action:'back-home'},
    empty: {tone:'quiet',icon:'inbox',title:'لا توجد نتائج',copy:'جرّب تغيير الفلتر أو عد إلى الصفحة السابقة.',primary:'العودة للرئيسية',action:'back-home'},
    error: {tone:'error',icon:'alert',title:'تعذّر تحميل الصفحة',copy:'حاول مرة ثانية، أو عد إلى الرئيسية إذا استمر الخلل.',primary:'إعادة المحاولة',action:'retry',secondary:'العودة للرئيسية'},
    offline: {tone:'warm',icon:'wifi',title:'أنت غير متصل الآن',copy:'تحقّق من الاتصال ثم أعد المحاولة.',primary:'إعادة المحاولة',action:'retry',secondary:'العودة للرئيسية'},
    retrying: {tone:'info',icon:'retry',title:'نحاول مرة ثانية',copy:'ننتظر النتيجة…',primary:'جارٍ المحاولة…',action:'retry',disabled:true},
    maintenance: {tone:'warm',icon:'wrench',title:'نرجع قريبًا',copy:'الخدمة تحت الصيانة. حاول مجددًا لاحقًا.',primary:'العودة للرئيسية',action:'back-home'},
    success: {tone:'good',icon:'check',title:'تم الحفظ بنجاح',copy:'يمكنك العودة إلى الرئيسية.',primary:'متابعة',action:'back-home'},
    notice: {tone:'info',icon:'info',title:'هناك تحديث جديد',copy:'يمكنك الآن مراجعة آخر التحديثات في إشعاراتك.'},
    integration: {tone:'error',icon:'alert',title:'تعذّر التأكد من حالة طلبك',copy:'لم يصل تأكيد بعد. نتحقّق من الحالة فقط دون إرسال طلب جديد.',primary:'تحقّق مجددًا',action:'retry',secondary:'العودة للرئيسية'}
  };
  let retried=false;
  const runtimePanel = key => {
    const item = runtimeStates[key] || runtimeStates.default;
    return `${topbar()}<div class="system-content">
      ${inlineNotice(noticeText)}
      <section class="system-state-panel system-state-panel--${item.tone}" role="${item.tone === 'error' ? 'alert' : 'status'}" aria-labelledby="system-state-title" ${item.disabled ? 'aria-busy="true"' : ''}>
        <span class="system-state-icon">${icons[item.icon]}</span>
        <h2 id="system-state-title">${item.title}</h2>
        <p>${item.copy}</p>
        ${retried && ['integration','offline','error'].includes(key)?'<p class="system-state-panel__meta" role="status">ما زال التعذّر قائمًا. حاول مجددًا لاحقًا.</p>':''}
        <div class="system-state-panel__actions">${primary(item.primary, item.action, item.disabled, item.action === 'retry' ? 'retry' : '')}${item.secondary ? secondary(item.secondary, item.secondary === 'العودة للرئيسية' ? 'back-home' : 'dismiss') : ''}</div>
      </section>
    </div>`;
  };
  const loadingView = () => `${topbar()}<div class="system-content"><section class="system-skeleton" aria-label="جارٍ التحميل" aria-busy="true"><span class="system-skeleton__icon"></span><span class="system-skeleton__line"></span><span class="system-skeleton__line system-skeleton__line--short"></span></section></div>`;
  const noticeView = () => `${topbar()}<div class="system-content">
    <div class="system-inline-notice system-inline-notice--info" role="status" aria-live="polite">
      ${icons.info}<span class="system-inline-notice__copy"><b>${runtimeStates.notice.title}</b><span>${runtimeStates.notice.copy}</span></span><button class="system-notice-dismiss" type="button" data-action="dismiss">فهمت</button>
    </div>
    <section class="system-notice-context" aria-labelledby="system-notice-context-title"><h2 id="system-notice-context-title">يمكنك المتابعة</h2><p>الإشعار لا يوقف بقية الاستخدام، ويمكنك إخفاؤه الآن أو مراجعته لاحقًا.</p></section>
  </div>`;

  const render = () => {
    const scrollTop = app.scrollTop;
    const active = app.contains(document.activeElement) ? document.activeElement : null;
    const focusAction = active?.dataset?.action;
    const focusState = active?.dataset?.state;
    const announcement = stateAnnouncement || (state === 'loading' ? 'جارٍ التحميل' : '');
    let surface;
    if (system==='permissions' && state==='manual') surface=areaPicker();
    else if (system === 'permissions') surface = state === 'default' || !permissionState[state] ? permissionsDefault() : permissionPanel(state);
    else if (state === 'loading') surface = loadingView();
    else if (state === 'notice') surface = noticeView();
    else surface = runtimePanel(state);
    let liveRegion = app.querySelector('#system-live');
    if (!liveRegion) {
      app.insertAdjacentHTML('afterbegin', '<div id="system-live" class="sr-only" role="status" aria-live="polite" aria-atomic="true"></div>');
      liveRegion = app.querySelector('#system-live');
    }
    if (!app.querySelector('svg[width="0"][height="0"]')) app.insertAdjacentHTML('afterbegin', sprite);
    app.querySelector('.system-shell')?.remove();
    app.insertAdjacentHTML('beforeend', `<div class="system-shell">${surface}</div>`);
    liveRegion.textContent = announcement;
    app.scrollTop = scrollTop;
    if (focusAction) {
      let candidate = [...app.querySelectorAll('[data-action]')].find(node => node.dataset.action === focusAction && node.dataset.state === focusState && !node.disabled);
      if (!candidate) candidate = app.querySelector('.system-state-panel [data-action]:not([disabled]), .system-notice-context [data-action], .system-topbar__back');
      candidate?.focus({ preventScroll: true });
    }
    stateAnnouncement = '';
  };

  const navigate = path=>location.assign(SparyRoleContext.link(path));
  const account=()=>navigate('../SH-05-account/index.html');
  function home(){
    const persona=SparyRoleContext.resolve(params.get('persona'));
    const mode=persona==='guest'?'guest':'customer';
    navigate('../../index.html?screen=home&frame=1&persona='+persona+'&mode='+mode);
  }
  function show(next,message=''){
    state=next;
    noticeText=message;
    stateAnnouncement=message||permissionState[state]?.title||runtimeStates[state]?.title||'';
    render();
  }
  app.addEventListener('change',event=>{
    if(event.target.name==='governorate'){
      governorate=event.target.value;area='';render();
      app.querySelector('[name="'+(governorate?'area':'governorate')+'"]').focus();
    }else if(event.target.name==='area'){
      area=event.target.value;
      app.querySelector('[data-action="confirm-area"]').disabled=!area;
    }
  });
  const retry=()=>{
    if(state==='retrying')return;
    const previous=state;
    show('retrying');
    window.setTimeout(()=>{
      if(state!=='retrying')return;
      retried=true;
      if(previous!=='integration' && navigator.onLine && params.get('retry')==='success')show('default','عاد الاتصال. يمكنك المتابعة.');
      else show(previous);
      app.querySelector('[data-action=retry], [data-action=back-home]')?.focus();
    },650);
  };
  app.addEventListener('click',e=>{
    const button=e.target.closest('[data-action]');
    if(!button || button.disabled)return;
    switch(button.dataset.action){
      case 'permission':return show(button.dataset.state);
      case 'back-default':case 'dismiss':return show('default');
      case 'resolve':
        if(state==='location-denied'){show('manual');app.querySelector('[name=governorate]').focus();return;}
        if(params.get('from') && params.get('from')!=='root-review' && history.length>1)return history.back();
        return show('default',state==='media-denied'?'لم تُرفق صورة. يمكنك متابعة الحقول المتاحة.':'ستبقى الإشعارات متوقفة.');
      case 'confirm-area':
        if(!areas[governorate]?.includes(area))return;
        return show('default','المنطقة المختارة يدويًا · '+governorate+'، '+area);
      case 'reapply':return navigate('../'+application+'/index.html?state=rejected&rejected='+rejected);
      case 'account':return account();
      case 'login':return navigate('../SH-02-auth/index.html?returnTo=account');
      case 'retry':return retry();
      case 'back':
        if(state==='manual')return show('location-denied');
        if(params.get('from') && params.get('from')!=='root-review' && history.length>1)return history.back();
        if(system==='permissions' && permissionState[state] && !params.get('space'))return show('default');
        return home();
      case 'back-home':return home();
    }
  });
  if(state==='retrying'){state='error';retry();}else render();
})();
