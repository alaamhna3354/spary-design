(() => {
  const app = document.querySelector('#notifications-app');
  if (!app) return;

  const params = new URLSearchParams(location.search);
  const store=window.sparyNotifications;
  const requestedRole=params.get('role') || params.get('mode') || 'customer';
  const fallback=params.get('roles')==='multi'?'customer-merchant-supplier':params.get('roles')?.replaceAll(',','-') ||
    (requestedRole==='customer'?'customer':'customer-'+requestedRole);
  const persona=SparyRoleContext.resolve(params.has('persona')?params.get('persona'):fallback);
  const scope=SparyRoleContext.namespace();
  const availableRoles=persona==='customer-merchant' ? ['merchant'] : SparyRoleContext.capabilitiesFor(persona);
  const initialRole=availableRoles.includes(requestedRole)?requestedRole:availableRoles[0] || 'customer';
  const initialState=persona==='guest' || params.get('state')==='guest' || params.get('persona')==='guest' || params.getAll('persona').length>1 ? 'guest':params.get('state') || 'default';
  const fromBell=params.get('from')==='bell';
  const offline=()=>initialState==='offline' || !navigator.onLine;
  let revoked=false;
  const active=()=>!revoked && initialState!=='guest' && SparyRoleContext.resolve(persona)===persona && scope===SparyRoleContext.namespace();
  const esc = value => String(value ?? '').replace(/[&<>"']/g, character => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[character]));
  const icons = {
    back: '<svg class="notification-icon" aria-hidden="true"><use href="#notification-i-back"></use></svg>',
    bell: '<svg class="notification-icon" aria-hidden="true"><use href="#notification-i-bell"></use></svg>',
    order: '<svg class="notification-icon" aria-hidden="true"><use href="#notification-i-order"></use></svg>',
    truck: '<svg class="notification-icon" aria-hidden="true"><use href="#notification-i-truck"></use></svg>',
    tag: '<svg class="notification-icon" aria-hidden="true"><use href="#notification-i-tag"></use></svg>',
    user: '<svg class="notification-icon" aria-hidden="true"><use href="#notification-i-user"></use></svg>',
    settings: '<svg class="notification-icon" aria-hidden="true"><use href="#notification-i-settings"></use></svg>',
    check: '<svg class="notification-icon" aria-hidden="true"><use href="#notification-i-check"></use></svg>',
    alert: '<svg class="notification-icon" aria-hidden="true"><use href="#notification-i-alert"></use></svg>',
    retry: '<svg class="notification-icon" aria-hidden="true"><use href="#notification-i-retry"></use></svg>',
    chevron: '<svg class="notification-icon" aria-hidden="true"><use href="#notification-i-chevron"></use></svg>'
  };
  const sprite = `<svg width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false">
    <symbol id="notification-i-back" viewBox="0 0 24 24"><path d="M5 12h14M13 6l6 6-6 6"/></symbol>
    <symbol id="notification-i-bell" viewBox="0 0 24 24"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9"/><path d="M13.7 21a2 2 0 0 1-3.4 0"/></symbol>
    <symbol id="notification-i-order" viewBox="0 0 24 24"><path d="M3 7.5 12 3l9 4.5v9L12 21l-9-4.5z"/><path d="M3 7.5 12 12l9-4.5M12 12v9"/></symbol>
    <symbol id="notification-i-truck" viewBox="0 0 24 24"><path d="M3 6h11v10H3zM14 9h4l3 3v4h-7"/><circle cx="7" cy="17.5" r="1.8"/><circle cx="17" cy="17.5" r="1.8"/></symbol>
    <symbol id="notification-i-tag" viewBox="0 0 24 24"><path d="M3 12V4h8l9 9-8 8z"/><circle cx="7.5" cy="8.5" r="1.3"/></symbol>
    <symbol id="notification-i-user" viewBox="0 0 24 24"><circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/></symbol>
    <symbol id="notification-i-settings" viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z"/></symbol>
    <symbol id="notification-i-check" viewBox="0 0 24 24"><path d="m5 12 4.2 4.2L19 6.5"/></symbol>
    <symbol id="notification-i-alert" viewBox="0 0 24 24"><path d="M12 4 21 20H3L12 4Z"/><path d="M12 9v4M12 17h.01"/></symbol>
    <symbol id="notification-i-retry" viewBox="0 0 24 24"><path d="M20 11a8 8 0 0 0-14.2-4.9L4 8M4 4v4h4M4 13a8 8 0 0 0 14.2 4.9L20 16M20 20v-4h-4"/></symbol>
    <symbol id="notification-i-chevron" viewBox="0 0 24 24"><path d="m6 9 6 6 6-6"/></symbol>
  </svg>`;

  const roleInfo = {
    customer: { accountLabel: 'حساب الزبون', spaceLabel: 'حساب الزبون', copy: 'تحديثات طلباتك وما يهمك على Spary.' },
    merchant: { accountLabel: 'حساب التاجر', spaceLabel: 'مساحة التاجر', copy: 'إشعارات متجرك ونشاطك' },
    supplier: { accountLabel: 'حساب المورد', spaceLabel: 'مساحة المورد', copy: 'إشعارات طلبات التوريد وكتالوجك' },
    provider: { accountLabel: 'حساب مزود الخدمة', spaceLabel: 'مساحة مزود الخدمة', copy: 'إشعارات إعلانات خدماتك واشتراكك' }
  };
  const state={
    view:['settings','save-error'].includes(initialState)?'settings':initialState,
    activeRole:initialRole,roleBuckets:{},notifications:[],roleMenuOpen:false,
    category:history.state?.noticeTab||'all',announcement:'',notice:'',
    saveError:initialState==='save-error',simulateError:initialState==='save-error',
    saving:false,draft:false,prefs:{},unavailable:false
  };
  function refresh(){
    if(!active()){
      state.view='guest';state.notifications=[];state.roleBuckets={};state.prefs={};return;
    }
    try{
      const buckets={};
      for(const role of availableRoles) {
        buckets[role]=initialState==='empty'?[]:store.list(persona,role);
        if(initialState==='all-read')buckets[role].forEach(row=>row.unread=false);
      }
      state.roleBuckets=buckets;
      state.notifications=buckets[state.activeRole]||[];
      state.unavailable=false;
    }catch{state.unavailable=true;}
    if(!['settings','loading','error'].includes(state.view)){
      state.view=offline()?'offline':state.unavailable?'error':'default';
    }
  }
  function loadPrefs(){
    try{Object.assign(state,store.channels(persona,state.activeRole));}
    catch{state.saveError=true;}
  }
  refresh();
  if(state.view==='settings')loadPrefs();
  const currentRoleInfo = () => roleInfo[state.activeRole] || roleInfo.customer;
  const unreadCount = () => state.notifications.filter(item => item.unread).length;
  const roleUnreadCount = roleId => (state.roleBuckets[roleId] || []).filter(item => item.unread).length;
  const unreadCopy = count => count ? SparyCount.text(count, 'unread') : 'ما في إشعارات غير مقروءة';
  const heroCopy = mode => {
    if (mode === 'settings') return { heading: 'تحكّم بالوصول،', emphasis: 'براحتك.', copy: 'اختَر القنوات وأنواع التحديثات التي تناسبك.' };
    if (state.view === 'guest') return { heading: 'إشعاراتك،', emphasis: 'بأمان.', copy: 'سجّل دخولك لتشوف التحديثات المرتبطة بحسابك.' };
    if (state.view === 'loading') return { heading: 'نجيب آخر', emphasis: 'تحديثاتك.', copy: 'لحظات ونرجعلك بآخر ما صار.' };
    if (state.view === 'offline') return { heading: 'آخر تحديثاتك،', emphasis: 'معك.', copy: 'الاتصال غير متاح، فخلّينا آخر نسخة موثوقة ظاهرة.' };
    if (state.view === 'error') return { heading: 'تحديثاتك،', emphasis: 'موجودة.', copy: 'صار عطل مؤقت، لكن آخر نسخة موثوقة ما زالت معك.' };
    return { heading: 'كل جديد،', emphasis: 'واضح.', copy: currentRoleInfo().copy };
  };
  const roleOption = roleId => {
    const info = roleInfo[roleId] || roleInfo.customer;
    const unread = roleUnreadCount(roleId);
    return `<button class="notification-role-option" type="button" role="option" data-action="role-select" data-value="${roleId}" aria-selected="${state.activeRole === roleId}"><span class="notification-role-option__icon">${icons.bell}</span><span class="notification-role-option__copy"><b>${esc(info.accountLabel)}</b><small>${esc(info.copy)}</small></span><span class="notification-role-option__count">${unread ? `الجديد · ${unread}` : 'لا جديد'}</span></button>`;
  };
  const roleContext = () => {
    const info = currentRoleInfo();
    const unread = unreadCount();
    if (availableRoles.length < 2) return `<div class="surface-page-context surface-page-context--static notification-page-context"><span class="surface-page-context__icon">${icons.bell}</span><span class="surface-page-context__copy"><small>${esc(info.accountLabel)}</small><b>${unreadCopy(unread)}</b></span><span class="notification-context-status">${unread ? 'جديد' : 'محدّث'}</span></div>`;
    const expanded = state.roleMenuOpen;
    return `<div class="notification-role-switcher${expanded ? ' is-open' : ''}"><button class="notification-role-switcher__trigger" type="button" data-action="role-toggle" aria-expanded="${expanded}" aria-controls="notification-role-menu"><span class="notification-role-switcher__icon">${icons.bell}</span><span class="notification-role-switcher__copy"><small>${esc(info.accountLabel)}</small><b>${unreadCopy(unread)}</b></span><span class="notification-role-switcher__affordance"><small>${SparyCount.text(availableRoles.length, 'role')}</small>${icons.chevron}</span></button><span class="notification-role-switcher__hint">الإشعارات مقسّمة حسب الدور</span>${expanded ? `<div class="notification-role-menu" id="notification-role-menu" role="listbox" aria-label="اختَر الدور لعرض إشعاراته">${availableRoles.map(roleOption).join('')}</div>` : ''}</div>`;
  };
  const heroContext = mode => {
    if (mode === 'settings') return `<div class="surface-page-context surface-page-context--static notification-page-context"><span class="surface-page-context__icon">${icons.settings}</span><span class="surface-page-context__copy"><small>تفضيلات الإشعارات</small><b>${currentRoleInfo().accountLabel}</b></span><span class="notification-context-status">تفضيلاتك</span></div>`;
    if (state.view === 'guest') return `<div class="surface-page-context surface-page-context--static notification-page-context"><span class="surface-page-context__icon">${icons.user}</span><span class="surface-page-context__copy"><small>وصول آمن</small><b>سجّل دخولك لتشوف إشعاراتك</b></span></div>`;
    if (state.view === 'loading') return `<div class="surface-page-context surface-page-context--static notification-page-context"><span class="surface-page-context__icon">${icons.bell}</span><span class="surface-page-context__copy"><small>الحالة</small><b>عم نحمّل آخر التحديثات</b></span></div>`;
    const unread = unreadCount();
    const isProblem = state.view === 'offline' || state.view === 'error';
    const status = state.view === 'offline' ? 'غير متصل' : state.view === 'error' ? 'آخر نسخة' : unread ? 'جديد' : 'محدّث';
    if (availableRoles.length < 2) return `<div class="surface-page-context surface-page-context--static notification-page-context"><span class="surface-page-context__icon">${icons.bell}</span><span class="surface-page-context__copy"><small>${esc(currentRoleInfo().accountLabel)}</small><b>${unreadCopy(unread)}</b></span><span class="notification-context-status${isProblem ? ' notification-context-status--warning' : ''}">${status}</span></div>`;
    return roleContext();
  };
  const topbar = (title = 'الإشعارات', mode = 'list') => {
    const copy = heroCopy(mode);
    const backAction = mode === 'settings' ? 'list' : 'back';
    const rightAction = mode === 'settings'
      ? `<button class="surface-top-action surface-top-action--static notification-hero-action" type="button" data-action="list" aria-label="العودة إلى الإشعارات">${icons.bell}</button>`
      : state.view === 'guest' || state.view === 'loading'
        ? `<span class="surface-top-action surface-top-action--static notification-hero-action" aria-hidden="true">${icons.bell}</span>`
        : `<button class="surface-top-action surface-top-action--accent notification-hero-action" type="button" data-action="settings" aria-label="إعدادات الإشعارات">${icons.settings}</button>`;
    return `<header class="surface-page-hero surface-page-hero--generic notification-page-hero">
      <div class="surface-page-top"><button class="surface-top-action notification-hero-action" type="button" data-action="${backAction}" aria-label="${mode === 'settings' ? 'العودة إلى الإشعارات' : 'رجوع'}">${icons.back}</button><div class="surface-page-brand surface-page-brand--page-title"><span class="surface-page-brand__icon">${icons.bell}</span><span>${esc(title)}</span></div>${rightAction}</div>
      <div class="surface-page-copy"><h1>${esc(copy.heading)} <em>${esc(copy.emphasis)}</em></h1><p>${esc(copy.copy)}</p></div>
      ${heroContext(mode)}
    </header>`;
  };
  const notice = (copy, tone = '') => `<div class="notification-notice ${tone ? `notification-notice--${tone}` : ''}" role="${tone === 'error' ? 'alert' : 'status'}">${tone === 'error' ? icons.alert : tone === 'success' ? icons.check : icons.bell}<span>${copy}</span></div>`;
  const filtered = () => state.category === 'all' ? state.notifications : state.notifications.filter(item => item.type === state.category);
  const filterTabs = () => [['all', 'الكل'], ...(state.activeRole==='provider'?[]:[['orders', 'الطلبات']]), ['offers', 'العروض'], ['account', 'الحساب']].map(([id, label]) => `<button class="notification-filter" type="button" data-action="filter" data-value="${id}" aria-pressed="${state.category === id}">${label}</button>`).join('');
  const notificationRow = item => `<button class="notification-row ${item.unread ? 'is-unread' : ''}" type="button" data-action="read" data-urgent="${!!item.urgent}" data-kind="${item.type}" ${item.sound?'data-sound="new-order"':''} data-id="${esc(item.id)}" aria-label="${item.unread ? 'غير مقروء. ' : ''}${esc(item.title)}، ${esc(item.time)}. ${esc(item.copy)}${item.sound?" تنبيه طلب جديد":""}${item.dest && state.view==='default'?"، عرض التفاصيل":""}">
    <span class="notification-row__icon">${item.sound?icons.bell:icons[item.icon] || icons.bell}</span>
    <span class="notification-row__copy">
      <span class="notification-row__top">
        <b class="notification-row__title">${esc(item.title)}</b>
        <span class="notification-row__status"><time class="notification-row__time">${esc(item.time)}</time>${item.unread ? '<span class="notification-row__unread">جديد</span>' : ''}</span>
      </span>
      <p>${esc(item.copy)}</p>

      ${item.dest && state.view==='default'?'<span class="notification-open">عرض التفاصيل</span>':''}
    </span>
  </button>`;
  const emptyInline = `<div class="notification-state notification-state--inline"><span class="notification-state__icon">${icons.bell}</span><h1>لا توجد إشعارات هنا</h1><p>تظهر هنا آخر التحديثات عند وصولها.</p></div>`;
  const listView = () => {
    const rows = filtered();
    const unread = unreadCount();
    return `${topbar()}<main class="notification-content">
      <p class="sr-only" aria-live="polite">${esc(state.announcement)}</p>
      <section class="notification-intro" aria-labelledby="notifications-title"><h1 id="notifications-title">${store.demo?'مثال مستقل':'آخر التحديثات'}</h1><span class="notification-count" role="group" aria-label="${unreadCopy(unread)}"><span aria-hidden="true">الجديد · ${unread}</span></span></section>
      ${state.notice ? notice(state.notice, state.notice.startsWith('تغيّرت')?'':'success') : ''}
      ${state.notifications.length?`<div class="notification-toolbar"><p>القراءة لكل فئات ${currentRoleInfo().accountLabel}.</p><button class="notification-mark-all" aria-label="قراءة الكل ضمن ${currentRoleInfo().accountLabel} بكل الفئات" type="button" data-action="mark-all" ${unread ? '' : 'disabled'}>قراءة الكل</button></div>`:''}
      <div class="notification-filters" role="group" aria-label="تصفية الإشعارات">${filterTabs()}</div>
      ${rows.length ? `<section class="notification-list" aria-label="قائمة الإشعارات">${rows.map(notificationRow).join('')}</section>` : emptyInline}
      <aside class="notification-channel-note">${icons.settings}<span>اختر قنوات وصول التنبيهات.<button type="button" data-action="settings">إعدادات القنوات</button></span></aside>
    </main>`;
  };
  const guestView = () => `${topbar()}<main class="notification-state"><span class="notification-state__icon">${icons.user}</span><h1>سجّل دخولك لتشوف إشعاراتك</h1><p>الإشعارات مرتبطة بحسابك وطلباتك، وما بنعرض أي بيانات خاصة للضيف.</p><button class="notification-primary" type="button" data-action="login">الدخول برقم الموبايل</button><button class="notification-secondary" type="button" data-action="back-account">العودة إلى حسابي</button></main>`;
  const loadingView = () => `${topbar()}<main class="notification-content"><section class="notification-intro"><div><h1>الإشعارات</h1><p>عم نجيب آخر التحديثات…</p></div></section><div class="notification-skeleton" aria-label="جارٍ تحميل الإشعارات" aria-busy="true">${[1, 2, 3].map(() => '<div class="notification-skeleton__row"><span class="notification-skeleton__icon"></span><span class="notification-skeleton__copy"><i class="notification-skeleton__line"></i><i class="notification-skeleton__line notification-skeleton__line--short"></i></span></div>').join('')}</div></main>`;
  const errorView = offline => {
    const rows = filtered();
    return `${topbar()}<main class="notification-content">
      <section class="notification-intro" aria-labelledby="notifications-title"><h1 id="notifications-title">آخر التحديثات</h1>
        <span class="notification-count" aria-label="${unreadCopy(unreadCount())}">الجديد · ${unreadCount()}</span>
      </section>
      ${notice(offline?'دون اتصال. لن تُحتسب قراءة جديدة حتى يعود الاتصال.':'تعذّر تحديث الإشعارات. لن يتغيّر العداد قبل تأكيد القراءة.','error')}
      <button class="notification-secondary notification-retry" type="button" data-action="retry">${icons.retry} إعادة المحاولة</button>
      <div class="notification-filters" role="group" aria-label="تصفية الإشعارات">${filterTabs()}</div>
      ${rows.length ? `<section class="notification-list" aria-label="آخر إشعارات موثوقة">${rows.map(notificationRow).join('')}</section>` :
        '<p class="notification-day">لا توجد إشعارات محفوظة هنا.</p>'}
      <aside class="notification-channel-note">${icons.settings}<span>تقدر تعدّل القنوات وتحفظها بعد الاتصال.<button type="button" data-action="settings">إعدادات القنوات</button></span></aside>
    </main>`;
  };
  const preferenceRow=(id,icon,title,copy)=>`<div class="notification-preference">
    <span class="notification-preference__icon">${icons[icon]}</span>
    <span class="notification-preference__copy"><b>${title}</b><span id="pref-${id}">${copy}</span></span>
    <button class="notification-toggle" type="button" data-action="toggle-pref" data-value="${id}"
      aria-label="${title}، ${state.prefs[id]?'مفعّل':'متوقف'}" aria-describedby="pref-${id}" aria-pressed="${state.prefs[id]}" ${state.saving?'disabled':''}></button></div>`;
  const settingsView=()=>`${topbar('إعدادات الإشعارات','settings')}<main class="notification-settings">
    <header class="notification-settings__header"><h1>كيف تصلك التحديثات؟</h1>
    <p class="notification-settings__intro">${currentRoleInfo().accountLabel} · يبقى رمز الدخول عبر SMS حتى لو أوقفت تنبيهات الطلبات.</p></header>
    ${offline()?notice('أنت غير متصل. تبقى اختياراتك مسودة حتى تعود وتحفظها.','error'):
      state.saveError?notice('تعذّر حفظ التفضيلات. اختياراتك ظاهرة، حاول مجددًا.','error'):
      state.draft?notice('لديك تغييرات لم تُحفظ بعد.') : ''}
    <section class="notification-settings__section"><h2>قنوات الوصول</h2>
      <div class="notification-preference-list">
        ${preferenceRow('push','bell','إشعارات التطبيق','تنبيهات على جهازك عند السماح بها.')}
        ${preferenceRow('browser','bell','إشعارات المتصفح','تتطلب إذن المتصفح.')}
        ${state.activeRole==='provider'?'':preferenceRow('sms','user','رسائل الطلبات SMS','لتنبيهات الطلبات التي تفعّلها الإدارة فقط.')}
      </div>
    </section>
    <section class="notification-settings__section"><h2>أنواع الإشعارات</h2>
      <div class="notification-preference-list">
        ${state.activeRole==='provider'?preferenceRow('listings','tag','الإعلانات والاشتراك','حالة الظهور والتجديد.'):
          preferenceRow('orders','order','الطلبات والتوصيل','تحديثات الطلب والمهل والتسليم.')}
        ${preferenceRow('offers','tag','العروض من الإدارة','عبر التطبيق والمتصفح فقط.')}
        ${preferenceRow('account','user','الحساب والدعم','ردود الإدارة وتحديثات الحساب.')}
      </div>
    </section>
    <button class="notification-primary notification-save" type="button" data-action="save" ${state.saving?'disabled':''}>${state.saving?'جارٍ الحفظ…':`${icons.check} حفظ التفضيلات`}</button>
  </main>`;
  // Reveal the selected category within its own strip, including after text scaling.
  const revealCategory = () => {
    const tab = app.querySelector('.notification-filter[aria-pressed="true"]');
    if (!tab) return;
    const strip = tab.parentElement;
    const box = strip.getBoundingClientRect();
    const item = tab.getBoundingClientRect();
    strip.scrollLeft += Math.min(0, item.left - box.left - 4) + Math.max(0, item.right - box.right + 4);
  };
  const categoryResize = new ResizeObserver(revealCategory);

  const render = () => {
    const scrollTop = app.scrollTop;
    const active = app.contains(document.activeElement) ? document.activeElement : null;
    const focusAction = active?.dataset?.action;
    const focusId = active?.dataset?.id;
    const focusValue = active?.dataset?.value;
    let surface = listView();
    if (state.view === 'guest') surface = guestView();
    if (state.view === 'loading') surface = loadingView();
    if (state.view === 'error') surface = errorView(false);
    if (state.view === 'offline') surface = errorView(true);
    if (state.view === 'settings') surface = settingsView();

    app.innerHTML = `${sprite}<div class="notification-shell">${surface}</div>`;
    app.scrollTop = scrollTop;
    categoryResize.disconnect();
    const category = app.querySelector('.notification-filter[aria-pressed="true"]');
    if (category) {
      category.parentElement.querySelectorAll('.notification-filter').forEach(tab => categoryResize.observe(tab));
      categoryResize.observe(category.parentElement);
      revealCategory();
    }
    if (focusAction) {
      const candidate = [...app.querySelectorAll('[data-action]')].find(node => node.dataset.action === focusAction && node.dataset.id === focusId && node.dataset.value === focusValue);
      if (candidate && !candidate.disabled) candidate.focus({ preventScroll: true });
      else if (focusAction === 'role-select') app.querySelector('[data-action="role-toggle"]')?.focus({ preventScroll: true });
      else if (focusAction === 'mark-all') category?.focus({ preventScroll: true });
    }
  };

  function publish(type,detail){
    if(fromBell && parent!==window && location.protocol==='file:' && !store.demo){
      parent.postMessage({type,role:state.activeRole,...detail},'*');
    }
  }
  function repeatRead(){
    if(!active() || offline() || state.unavailable || initialState==='all-read')return;
    const ids=state.notifications.filter(row=>!row.unread).map(row=>row.id);
    if(ids.length)publish('spary:bell-read',{ids});
  }
  const focusTop=()=>{
    app.scrollTop=0;
    const title=app.querySelector('.notification-notice, main h1');
    if(title){title.tabIndex=-1;title.focus({preventScroll:true});}
  };
  const display=()=>{render();focusTop();};
  function back(){
    if(state.roleMenuOpen){state.roleMenuOpen=false;render();app.querySelector('[data-action="role-toggle"]')?.focus();return;}
    if(state.view==='settings'){
      state.saving=false;state.view='default';state.notice='';refresh();display();return;
    }
    if(fromBell && window.parent!==window){
      repeatRead();
      window.parent.postMessage({type:'spary:bell-close'},location.protocol==='file:'?'*':location.origin);return;
    }
    if(params.get('from') && history.length>1){history.back();return;}
    const link=new URL('../SH-05-account/index.html',location.href);
    const user=active()?persona:'guest';
    link.search=new URLSearchParams({persona:user,state:user==='guest'?'guest':'logged',mode:'customer',role:'customer',embedded:params.get('embedded')==='1'?'1':'0'});
    location.assign(link);
  }
  function destination(item){
    if(!item.dest)return;
    const target=new URL('../'+item.dest.path+'/index.html',location.href);
    const role=state.activeRole;
    const query=new URLSearchParams({persona,role,mode:role,from:'notification',...item.dest.args});
    if(params.get('embedded')==='1'||fromBell)query.set('embedded','1');
    if(fromBell)query.set('bell','1');
    if(params.get('scenario'))query.set('scenario',params.get('scenario'));
    target.search=query;
    history.replaceState({noticeTab:state.category,noticeId:item.id,top:app.scrollTop},'');
    location.assign(target);
  }
  function mark(id){
    if(offline() || state.view==='error' || state.unavailable){
      state.view=offline()?'offline':'error';display();return;
    }
    const previous=state.notifications;
    const row=previous.find(item=>item.id===id);
    refresh();
    if(state.unavailable || !active()){display();return;}
    const item=state.notifications.find(item=>item.id===id);
    if(id && (!item || !row || row.title!==item.title || row.copy!==item.copy)){
      state.notice='تغيّرت حالة الطلب. راجع آخر تحديث قبل المتابعة.';
      display();return;
    }
    try{
      const rows=item?[item]:previous.filter(r=>r.unread);
      const ids=rows.map(r=>r.id);
      store.mark(persona,state.activeRole,ids);
      refresh();
      publish('spary:bell-read',{ids});
    }catch{state.view='error';display();return;}
    state.notice=item?'':`عُلّمت كل إشعارات ${currentRoleInfo().accountLabel} كمقروءة.`;
    render();
    if(item)destination(item);
  }
  function save(){
    if(state.saving)return;
    if(offline()){state.saveError=true;display();return;}
    state.saveError=false;state.saving=true;
    const role=state.activeRole;
    render();
    setTimeout(()=>{
      if(!state.saving || state.view!=='settings' || role!==state.activeRole || !active())return;
      state.saving=false;
      try{
        if(state.simulateError || offline())throw Error();
        store.edit(persona,role,state.prefs,true);state.draft=false;
        publish('spary:bell-channels',{prefs:state.prefs,save:true});
        state.view='default';state.notice='حُفظت تفضيلات الإشعارات في المعاينة.';refresh();
      }catch{state.saveError=true;state.simulateError=false;}
      display();
    },350);
  }
  app.addEventListener('click',event=>{
    const button=event.target.closest('[data-action]');
    if(!button)return;
    const {action,value,id}=button.dataset;
    if(['back','back-account','list'].includes(action))return back();
    if(action==='login')return authJourney.start('notifications');
    if(!active()){refresh();display();return;}
    if(action==='role-toggle'){state.roleMenuOpen=!state.roleMenuOpen;render();return;}
    if(action==='role-select' && availableRoles.includes(value)){
      repeatRead();
      state.activeRole=value;state.roleMenuOpen=false;state.category='all';state.notice='';
      params.set('role',value);params.set('mode',value);
      const here=new URL(location.href);here.search=params;
      try{history.replaceState({},'',here);}catch{}
      refresh();
      state.announcement=`${currentRoleInfo().accountLabel}. ${unreadCopy(unreadCount())}.`;
      render();return;
    }
    if(action==='filter'){state.notice='';state.category=value;render();}
    if(action==='read')return mark(id);
    if(action==='mark-all')return mark();
    if(action==='settings'){state.view='settings';state.saveError=false;loadPrefs();display();}
    if(action==='toggle-pref' && Object.hasOwn(state.prefs,value) && !state.saving){
      state.saveError=false;
      state.prefs[value]=!state.prefs[value];
      try{
        store.edit(persona,state.activeRole,state.prefs);state.draft=true;
        publish('spary:bell-channels',{prefs:state.prefs,save:false});
      }
      catch{state.saveError=true;}
      render();app.querySelector('[data-action="toggle-pref"][data-value="'+value+'"]')?.scrollIntoView({block:'nearest'});
    }
    if(action==='save')save();
    if(action==='retry'){
      state.view='default';state.notice='';
      refresh();display();
    }
  });
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape' && !document.querySelector('dialog[open]')){e.preventDefault();back();}
  });
  function sync(force=false){
    if(document.hidden)return;
    const before=JSON.stringify([state.view,state.roleBuckets,state.unavailable]);
    refresh();
    if(force===true || before!==JSON.stringify([state.view,state.roleBuckets,state.unavailable]))render();
  }
  for(const name of ['focus','storage','pageshow','visibilitychange'])window.addEventListener(name,sync);
  for(const name of ['online','offline'])window.addEventListener(name,()=>{state.notice='';sync(true);});
  document.addEventListener('spary:rolechange',e=>{
    if(e.detail?.role!==persona || !e.detail?.capabilities?.includes(state.activeRole))revoked=true;
    sync();
  });
  setInterval(sync,5000);
  render();
  if(history.state?.noticeId && active()){
    app.scrollTop=history.state.top||0;
    [...app.querySelectorAll('[data-id]')].find(el=>el.dataset.id===history.state.noticeId)?.focus({preventScroll:true});
  }
})();
