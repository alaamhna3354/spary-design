(() => {
  const app = document.querySelector('#notifications-app');
  if (!app) return;

  const params = new URLSearchParams(location.search);
  const initialState = params.get('state') || 'default';
  const requestedRole = params.get('role') || 'customer';
  const validRoles = ['customer', 'merchant', 'supplier', 'provider'];
  const personaRoleSets = {
    customer: ['customer'],
    'customer-merchant': ['customer', 'merchant'],
    'customer-merchant-supplier': ['customer', 'merchant', 'supplier'],
    'customer-supplier': ['customer', 'supplier'],
    'customer-provider': ['customer', 'provider']
  };
  const requestedPersona = params.get('persona');
  const roleSetParam = params.get('roles');
  const parsedRoles = roleSetParam && roleSetParam !== 'multi'
    ? roleSetParam.split(',').filter(roleId => validRoles.includes(roleId))
    : [];
  const inferredRoles = personaRoleSets[requestedPersona]
    || (roleSetParam === 'multi'
      ? (requestedRole === 'supplier' ? ['customer', 'merchant', 'supplier'] : ['customer', 'merchant'])
      : requestedRole === 'merchant'
        ? ['customer', 'merchant']
        : requestedRole === 'supplier'
          ? ['customer', 'supplier']
          : requestedRole === 'provider'
            ? ['customer', 'provider']
            : ['customer']);
  const availableRoles = [...new Set([...(parsedRoles.length ? parsedRoles : inferredRoles), requestedRole].filter(roleId => validRoles.includes(roleId)))];
  const initialRole = availableRoles.includes(requestedRole) ? requestedRole : availableRoles[0] || 'customer';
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

  const data = {
    customer: [
      { id: 'order-received', type: 'orders', icon: 'order', title: 'استلمنا طلبك', copy: 'طلب رقم 1042 بانتظار تأكيد التاجر.', time: 'منذ 18 دقيقة', unread: true },
      { id: 'merchant-confirmed', type: 'orders', icon: 'check', title: 'التاجر أكّد القطعة', copy: 'النشامى لقطع الكوري أكّد توفر فحمات بريك لطلبك.', time: 'منذ ساعة', unread: true },
      { id: 'out-for-delivery', type: 'orders', icon: 'truck', title: 'طلبك خرج مع شركة التوصيل', copy: 'صار طلبك بالطريق إلى عمّان — الجبيهة.', time: 'أمس', unread: true },
      { id: 'offer', type: 'offers', icon: 'tag', title: 'خصم جديد قريب منك', copy: 'عرض سارٍ على مساعدات هيونداي من متجر النشامى.', time: 'أمس', unread: false },
      { id: 'support', type: 'account', icon: 'user', title: 'ردّ الإدارة على شكواك', copy: 'صار عندك رد جديد ضمن متابعة الشكوى.', time: 'قبل يومين', unread: false }
    ],
    merchant: [
      { id: 'new-order', type: 'orders', icon: 'order', title: 'طلب جديد — بانتظار ردّك', copy: 'طلب رقم 1042 يحتاج تأكيد توفر القطعة خلال وقت العمل.', time: 'منذ 10 دقائق', unread: true },
      { id: 'order-reminder', type: 'orders', icon: 'bell', title: 'تذكير: طلب ينتظر ردّك', copy: 'بقي وقت قصير قبل انتهاء مهلة الرد على الطلب.', time: 'منذ دقيقة', unread: true },
      { id: 'offer-ended', type: 'offers', icon: 'tag', title: 'انتهى عرض قطعة', copy: 'يمكنك مراجعة عروض متجرك وإنشاء عرض جديد من مساحة التاجر.', time: 'أمس', unread: false },
      { id: 'merchant-account', type: 'account', icon: 'user', title: 'تم تحديث بيانات متجرك', copy: 'يمكنك مراجعة حالة القطع والعروض المنشورة من مساحة التاجر.', time: 'قبل يومين', unread: false }
    ],
    supplier: [
      { id: 'supply-request', type: 'orders', icon: 'order', title: 'طلب توريد جديد', copy: 'طلب رقم 1042 من متجر النشامى بانتظار مراجعتك.', time: 'منذ 12 دقيقة', unread: true },
      { id: 'catalog-updated', type: 'account', icon: 'tag', title: 'تم تحديث كتالوجك', copy: 'تأكد من ظهور القطع وشرائح سعر الجملة كما تريد.', time: 'منذ ساعة', unread: true },
      { id: 'courier-pickup', type: 'orders', icon: 'truck', title: 'موعد تسليم لشركة التوصيل', copy: 'هناك طلب جاهز لتسليمه عبر شركة التوصيل الموجودة في التطبيق.', time: 'أمس', unread: false },
      { id: 'supplier-review', type: 'account', icon: 'user', title: 'تحديث على طلب صفة المورد', copy: 'يمكنك مراجعة حالة الطلب من حسابك.', time: 'قبل يومين', unread: false }
    ],
    provider: [
      { id: 'listing-review', type: 'account', icon: 'check', title: 'تمت مراجعة إعلان خدمتك', copy: 'إعلانك ظاهر ضمن دليل الخدمات بعد اعتماد المراجعة.', time: 'منذ 20 دقيقة', unread: true },
      { id: 'booking-request', type: 'orders', icon: 'order', title: 'تحديث على طلب خدمة', copy: 'راجع آخر تحديث ضمن مساحة مزود الخدمة.', time: 'منذ ساعة', unread: true },
      { id: 'provider-offer', type: 'offers', icon: 'tag', title: 'تحديث في ظهور إعلانك', copy: 'راجع حالة ظهور إعلان الخدمة من مساحتك.', time: 'أمس', unread: false }
    ]
  };
  const roleInfo = {
    customer: { accountLabel: 'حساب الزبون', spaceLabel: 'حساب الزبون', copy: 'تحديثات طلباتك وما يهمك على Spary.' },
    merchant: { accountLabel: 'حساب التاجر', spaceLabel: 'مساحة التاجر', copy: 'إشعارات متجرك ونشاطك' },
    supplier: { accountLabel: 'حساب المورد', spaceLabel: 'مساحة المورد', copy: 'إشعارات طلبات التوريد وكتالوجك' },
    provider: { accountLabel: 'حساب مزود الخدمة', spaceLabel: 'مساحة مزود الخدمة', copy: 'إشعارات إعلانات خدماتك واشتراكك' }
  };
  const createNotifications = currentRole => (initialState === 'empty' ? [] : (data[currentRole] || data.customer).map(item => ({ ...item, unread: initialState === 'all-read' ? false : item.unread })));
  const roleBuckets = Object.fromEntries(availableRoles.map(roleId => [roleId, createNotifications(roleId)]));
  const state = {
    view: initialState === 'settings' || initialState === 'save-error' ? 'settings' : initialState,
    activeRole: initialRole,
    roleBuckets,
    notifications: roleBuckets[initialRole] || [],
    roleMenuOpen: false,
    category: 'all',
    announcement: '',
    notice: initialState === 'success' ? 'تم تحديث تفضيلات الإشعارات في المعاينة.' : '',
    saveError: initialState === 'save-error',
    saving: false,
    prefs: { push: true, browser: true, sms: true, orders: true, offers: true, account: true }
  };

  const currentRoleInfo = () => roleInfo[state.activeRole] || roleInfo.customer;
  const unreadCount = () => state.notifications.filter(item => item.unread).length;
  const roleUnreadCount = roleId => (state.roleBuckets[roleId] || []).filter(item => item.unread).length;
  const unreadCopy = count => count ? `${count} إشعار غير مقروء` : 'ما في إشعارات غير مقروءة';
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
    return `<button class="notification-role-option" type="button" role="option" data-action="role-select" data-value="${roleId}" aria-selected="${state.activeRole === roleId}"><span class="notification-role-option__icon">${icons.bell}</span><span class="notification-role-option__copy"><b>${esc(info.accountLabel)}</b><small>${esc(info.copy)}</small></span><span class="notification-role-option__count">${unread ? `${unread} غير مقروء` : 'لا جديد'}</span></button>`;
  };
  const roleContext = () => {
    const info = currentRoleInfo();
    const unread = unreadCount();
    if (availableRoles.length < 2) return `<div class="surface-page-context surface-page-context--static notification-page-context"><span class="surface-page-context__icon">${icons.bell}</span><span class="surface-page-context__copy"><small>${esc(info.accountLabel)}</small><b>${unreadCopy(unread)}</b></span><span class="notification-context-status">${unread ? 'جديد' : 'محدّث'}</span></div>`;
    const expanded = state.roleMenuOpen;
    return `<div class="notification-role-switcher${expanded ? ' is-open' : ''}"><button class="notification-role-switcher__trigger" type="button" data-action="role-toggle" aria-expanded="${expanded}" aria-controls="notification-role-menu"><span class="notification-role-switcher__icon">${icons.bell}</span><span class="notification-role-switcher__copy"><small>${esc(info.accountLabel)}</small><b>${unreadCopy(unread)}</b></span><span class="notification-role-switcher__affordance"><small>${availableRoles.length} أدوار</small>${icons.chevron}</span></button><span class="notification-role-switcher__hint">الإشعارات مقسّمة حسب الدور</span>${expanded ? `<div class="notification-role-menu" id="notification-role-menu" role="listbox" aria-label="اختَر الدور لعرض إشعاراته">${availableRoles.map(roleOption).join('')}</div>` : ''}</div>`;
  };
  const heroContext = mode => {
    if (mode === 'settings') return `<div class="surface-page-context surface-page-context--static notification-page-context"><span class="surface-page-context__icon">${icons.settings}</span><span class="surface-page-context__copy"><small>تفضيلات الإشعارات</small><b>القنوات والأنواع قابلة للتعديل</b></span><span class="notification-context-status">تفضيلاتك</span></div>`;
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
  const filterTabs = () => [['all', 'الكل'], ['orders', 'الطلبات'], ['offers', 'العروض'], ['account', 'الحساب']].map(([id, label]) => `<button class="notification-filter" type="button" data-action="filter" data-value="${id}" aria-pressed="${state.category === id}">${label}</button>`).join('');
  const notificationRow = item => `<button class="notification-row ${item.unread ? 'is-unread' : ''}" type="button" data-action="read" data-id="${esc(item.id)}" aria-label="${item.unread ? 'غير مقروء. ' : ''}${esc(item.title)}: ${esc(item.copy)}">
    <span class="notification-row__icon">${icons[item.icon] || icons.bell}</span>
    <span class="notification-row__copy"><span class="notification-row__top"><b class="notification-row__title">${esc(item.title)}</b><time class="notification-row__time">${esc(item.time)}</time></span><p>${esc(item.copy)}</p></span>
    <span class="notification-row__status">${item.unread ? '<span class="notification-row__unread">جديد</span>' : ''}</span>
  </button>`;
  const emptyInline = `<div class="notification-state notification-state--inline"><span class="notification-state__icon">${icons.bell}</span><h1>ما عندك إشعارات جديدة</h1><p>لما يصير تحديث يخص طلبك أو حسابك، بتلاقيه هون.</p></div>`;
  const listView = () => {
    const rows = filtered();
    const unread = unreadCount();
    return `${topbar()}<main class="notification-content">
      <p class="sr-only" aria-live="polite">${esc(state.announcement)}</p>
      <section class="notification-intro" aria-labelledby="notifications-title"><div><h1 id="notifications-title">آخر التحديثات</h1><p>اضغط على أي إشعار لتمييزه كمقروء.</p></div><span class="notification-count" aria-label="${unread} غير مقروء">${unread} جديد</span></section>
      ${state.notice ? notice(state.notice, 'success') : ''}
      <div class="notification-toolbar"><div class="notification-filters" role="group" aria-label="تصفية الإشعارات">${filterTabs()}</div><button class="notification-mark-all" type="button" data-action="mark-all" ${unread ? '' : 'disabled'}>قراءة الكل</button></div>
      ${rows.length ? `<p class="notification-day">آخر التحديثات</p><section class="notification-list" aria-label="قائمة الإشعارات">${rows.map(notificationRow).join('')}</section>` : emptyInline}
      <aside class="notification-channel-note">${icons.settings}<span>تقدر تتحكم بقنوات الوصول وتخلي إشعارات الطلبات المهمة مفعّلة.<button type="button" data-action="settings">إعدادات القنوات</button></span></aside>
    </main>`;
  };
  const guestView = () => `${topbar()}<main class="notification-state"><span class="notification-state__icon">${icons.user}</span><h1>سجّل دخولك لتشوف إشعاراتك</h1><p>الإشعارات مرتبطة بحسابك وطلباتك، وما بنعرض أي بيانات خاصة للضيف.</p><button class="notification-primary" type="button" data-action="login">الدخول برقم الموبايل</button><button class="notification-secondary" type="button" data-action="back-account">العودة إلى حسابي</button></main>`;
  const loadingView = () => `${topbar()}<main class="notification-content"><section class="notification-intro"><div><h1>الإشعارات</h1><p>عم نجيب آخر التحديثات…</p></div></section><div class="notification-skeleton" aria-label="جارٍ تحميل الإشعارات" aria-busy="true">${[1, 2, 3].map(() => '<div class="notification-skeleton__row"><span class="notification-skeleton__icon"></span><span class="notification-skeleton__copy"><i class="notification-skeleton__line"></i><i class="notification-skeleton__line notification-skeleton__line--short"></i></span></div>').join('')}</div></main>`;
  const errorView = offline => {
    const rows = filtered();
    const unread = unreadCount();
    const copy = offline ? 'افحص الإنترنت وحاول مرة ثانية. آخر إشعاراتك الموثوقة تبقى ظاهرة.' : 'صار عطل مؤقت. جرّب مرة ثانية، وما بنعتبر أي تحديث مقروء قبل ما يثبت.';
    return `${topbar()}<main class="notification-content">
      ${notice(offline ? 'الاتصال غير متاح؛ نعرض آخر إشعاراتك الموثوقة.' : 'تعذّر تحديث الإشعارات الآن؛ نعرض آخر نسخة موثوقة.', 'error')}
      <section class="notification-intro" aria-labelledby="notifications-error-title"><div><h1 id="notifications-error-title">${offline ? 'الإشعارات تحتاج اتصالًا' : 'ما قدرنا نحدّث إشعاراتك'}</h1><p>${copy}</p></div><span class="notification-count" aria-label="${unread} غير مقروء">${unread} جديد</span></section>
      <button class="notification-primary notification-retry" type="button" data-action="retry">${icons.retry} إعادة المحاولة</button>
      ${rows.length ? `<p class="notification-day">آخر نسخة موثوقة</p><section class="notification-list" aria-label="آخر إشعارات موثوقة">${rows.map(notificationRow).join('')}</section>` : emptyInline}
      <aside class="notification-channel-note">${icons.settings}<span>تقدر تغيّر قنوات الوصول حتى بعد عودة الاتصال.<button type="button" data-action="settings">إعدادات القنوات</button></span></aside>
    </main>`;
  };
  const preferenceRow = (id, icon, title, copy, kind = 'toggle') => `<div class="notification-preference"><span class="notification-preference__icon">${icons[icon]}</span><span class="notification-preference__copy"><b>${title}</b><span>${copy}</span></span><button class="notification-toggle" type="button" data-action="toggle-pref" data-value="${id}" aria-pressed="${state.prefs[id]}"><span class="sr-only">${state.prefs[id] ? 'مفعّل' : 'متوقف'}</span></button></div>`;
  const settingsView = () => `${topbar('إعدادات الإشعارات', 'settings')}<main class="notification-settings"><header class="notification-settings__header"><h1>اختَر كيف توصلك التحديثات</h1><p class="notification-settings__intro">التفضيلات قابلة للتغيير لاحقًا. كود الدخول OTP يبقى عبر SMS، أما باقي الأنواع فتتبع القنوات المفعّلة.</p></header>${state.saveError ? notice('تعذّر حفظ التفضيلات الآن. جرّب مرة ثانية؛ اختياراتك ما زالت ظاهرة.', 'error') : ''}<section class="notification-settings__section"><h2>قنوات الوصول</h2><p>فعّل القناة المناسبة لكل إشعار.</p><div class="notification-preference-list">${preferenceRow('push', 'bell', 'إشعارات التطبيق', 'تحديثات الطلبات والعروض داخل Spary.')}${preferenceRow('browser', 'bell', 'إشعارات المتصفح', 'متاحة عندما تسمح من إعدادات جهازك.')}${preferenceRow('sms', 'user', 'رسائل SMS', 'للـ OTP وإشعارات الطلب التشغيلية عند تفعيلها.')}</div></section><section class="notification-settings__section"><h2>أنواع مهمة</h2><p>لا توقف التحديثات التي تحتاجها لإكمال الطلب.</p><div class="notification-preference-list">${preferenceRow('orders', 'order', 'الطلبات والتوصيل', 'استلام الطلب، تأكيد التاجر، والخروج للتوصيل.')}${preferenceRow('offers', 'tag', 'العروض من الإدارة', 'العروض المناسبة للمستلم، دون افتراض إرسالها عبر SMS.')}${preferenceRow('account', 'user', 'الحساب والدعم', 'رد الإدارة، الشكاوى، وتحديثات الحساب.')}</div></section><button class="notification-primary notification-save" type="button" data-action="save" ${state.saving ? 'disabled' : ''}>${state.saving ? 'جارٍ الحفظ…' : `${icons.check} حفظ التفضيلات`}</button></main>`;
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
    if (state.view === 'empty') { state.notifications = []; surface = listView(); }
    app.innerHTML = `${sprite}<div class="notification-shell">${surface}</div>`;
    app.scrollTop = scrollTop;
    if (focusAction) {
      const candidate = [...app.querySelectorAll('[data-action]')].find(node => node.dataset.action === focusAction && node.dataset.id === focusId && node.dataset.value === focusValue);
      candidate?.focus({ preventScroll: true });
    }
  };

  const navigate = (route, fallback, result = null) => {
    const target = window.parent !== window ? window.parent : window;
    target.dispatchEvent(new CustomEvent('spary:navigate', { detail: { route, result } }));
    if (target === window) window.location.assign(fallback);
  };

  app.addEventListener('click', event => {
    const target = event.target.closest('[data-action]');
    if (!target) return;
    const action = target.dataset.action;
    if (action === 'role-toggle') { state.roleMenuOpen = !state.roleMenuOpen; render(); return; }
    if (action === 'role-select') {
      const nextRole = target.dataset.value;
      if (!availableRoles.includes(nextRole)) return;
      state.activeRole = nextRole;
      state.notifications = state.roleBuckets[nextRole] || [];
      state.category = 'all';
      state.roleMenuOpen = false;
      state.notice = '';
      state.announcement = `عم تعرض الآن إشعارات ${roleInfo[nextRole].accountLabel}. ${unreadCopy(unreadCount())}.`;
      params.set('role', nextRole);
      try { window.history.replaceState({}, '', `${window.location.pathname}?${params.toString()}${window.location.hash}`); } catch {}
      render();
      return;
    }
    if (action === 'filter') { state.category = target.dataset.value || 'all'; render(); }
    if (action === 'read') { const item = state.notifications.find(notification => notification.id === target.dataset.id); if (item) { item.unread = false; render(); } }
    if (action === 'mark-all') { state.notifications.forEach(item => { item.unread = false; }); state.notice = `تم تعليم كل إشعارات ${currentRoleInfo().accountLabel} كمقروءة في المعاينة.`; render(); }
    if (action === 'settings') { state.view = 'settings'; render(); }
    if (action === 'list') { state.view = 'default'; state.saveError = false; state.notice = ''; state.roleMenuOpen = false; render(); }
    if (action === 'toggle-pref') { const id = target.dataset.value; if (id) { state.prefs[id] = !state.prefs[id]; render(); } }
    if (action === 'save') {
      state.saveError = false;
      state.saving = true;
      render();
      window.setTimeout(() => {
        state.saving = false;
        if (initialState === 'save-error') { state.saveError = true; render(); return; }
        state.view = 'default';
        state.notice = 'تم حفظ تفضيلات الإشعارات في المعاينة.';
        render();
      }, 420);
    }
    if (action === 'retry') { state.view = 'default'; state.notice = 'رجعت الإشعارات للمعاينة.'; render(); }
    if (action === 'login') { navigate('/auth/phone', '../SH-02-auth/index.html', { returnTo: '/notifications' }); state.notice = 'الوجهة التالية: تسجيل الدخول ثم العودة إلى الإشعارات.'; state.view = 'guest'; render(); }
    if (action === 'back-account') { if (params.get('from')) { window.history.back(); return; } navigate('/account', '../SH-05-account/index.html?state=guest'); }
    if (action === 'back') { if (params.get('from')) { window.history.back(); return; } navigate('/account', '../../index.html?from=sh07'); }
  });

  app.addEventListener('keydown', event => {
    if (event.key === 'Escape' && state.roleMenuOpen) { state.roleMenuOpen = false; render(); }
  });

  render();
})();
