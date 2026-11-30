(() => {
  const app = document.querySelector('#addresses-app');
  if (!app) return;

  const icons = {
    back: '<svg class="address-icon" aria-hidden="true"><use href="#address-i-back"></use></svg>',
    pin: '<svg class="address-icon" aria-hidden="true"><use href="#address-i-pin"></use></svg>',
    home: '<svg class="address-icon" aria-hidden="true"><use href="#address-i-home"></use></svg>',
    edit: '<svg class="address-icon address-icon--small" aria-hidden="true"><use href="#address-i-edit"></use></svg>',
    trash: '<svg class="address-icon address-icon--small" aria-hidden="true"><use href="#address-i-trash"></use></svg>',
    plus: '<svg class="address-icon address-icon--small" aria-hidden="true"><use href="#address-i-plus"></use></svg>',
    check: '<svg class="address-icon address-icon--small" aria-hidden="true"><use href="#address-i-check"></use></svg>',
    alert: '<svg class="address-icon" aria-hidden="true"><use href="#address-i-alert"></use></svg>',
    location: '<svg class="address-icon address-icon--small" aria-hidden="true"><use href="#address-i-location"></use></svg>',
    user: '<svg class="address-icon" aria-hidden="true"><use href="#address-i-user"></use></svg>',
    retry: '<svg class="address-icon" aria-hidden="true"><use href="#address-i-retry"></use></svg>'
  };

  const initialState = new URLSearchParams(location.search).get('state') || 'default';
  const esc = value => String(value ?? '').replace(/[&<>"']/g, character => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[character]));
  const seededAddresses = [
    { id: 'home', label: 'البيت', governorate: 'عمّان', area: 'الجبيهة', details: 'بناية ١٢، الطابق الثالث، قرب دوّار الجامعة', location: false },
    { id: 'work', label: 'الشغل', governorate: 'عمّان', area: 'الشميساني', details: 'شارع الأمير شاكر، مبنى ٧، مكتب ٢٠٤', location: true }
  ];

  const state = {
    view: initialState,
    addresses: initialState === 'empty' ? [] : seededAddresses.map(address => ({ ...address })),
    selectedId: 'home',
    editingId: initialState === 'edit' ? 'work' : null,
    formError: false,
    formDraft: initialState === 'save-error' ? { label: 'البيت', governorate: 'عمّان', area: 'الجبيهة', details: 'بناية ١٢، الطابق الثالث، قرب دوّار الجامعة' } : null,
    saveError: initialState === 'save-error',
    forceSaveError: initialState === 'save-error',
    locationDenied: initialState === 'location-denied',
    locationSelected: false,
    deleteId: initialState === 'delete' ? 'work' : null,
    toast: initialState === 'success' ? 'تم حفظ عنوان التوصيل.' : '',
    checkout: initialState === 'checkout',
    checkoutNeedsSelection: false,
    navigationNotice: '',
    isSaving: initialState === 'saving'
  };

  const sprite = `
    <svg width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false">
      <symbol id="address-i-back" viewBox="0 0 24 24"><path d="M5 12h14M13 6l6 6-6 6"/></symbol>
      <symbol id="address-i-pin" viewBox="0 0 24 24"><path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/></symbol>
      <symbol id="address-i-home" viewBox="0 0 24 24"><path d="m3 11 9-7 9 7v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1v-9Z"/><path d="M9 21v-6h6v6"/></symbol>
      <symbol id="address-i-edit" viewBox="0 0 24 24"><path d="M13.5 6.5 17.5 10.5M4 20l4.1-.8L19 8.3a2.8 2.8 0 0 0-4-4L4.1 15.2 4 20Z"/></symbol>
      <symbol id="address-i-trash" viewBox="0 0 24 24"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/></symbol>
      <symbol id="address-i-plus" viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></symbol>
      <symbol id="address-i-check" viewBox="0 0 24 24"><path d="m5 12 4.2 4.2L19 6.5"/></symbol>
      <symbol id="address-i-alert" viewBox="0 0 24 24"><path d="M12 4 21 20H3L12 4Z"/><path d="M12 9v4M12 17h.01"/></symbol>
      <symbol id="address-i-location" viewBox="0 0 24 24"><path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z"/><path d="M12 8v4M10 10h4"/></symbol>
      <symbol id="address-i-user" viewBox="0 0 24 24"><circle cx="12" cy="8" r="4"/><path d="M4.5 21c.8-4 3.3-6 7.5-6s6.7 2 7.5 6"/></symbol>
      <symbol id="address-i-retry" viewBox="0 0 24 24"><path d="M20 11a8 8 0 0 0-14.2-4.9L4 8M4 4v4h4M4 13a8 8 0 0 0 14.2 4.9L20 16M20 20v-4h-4"/></symbol>
    </svg>`;

  const heroCopy = mode => {
    if (mode === 'form') return { lead: 'عنوانك،', emphasis: 'واضح.', copy: 'أدخل التفاصيل التي يحتاجها مندوب التوصيل، والموقع على الخريطة اختياري.' };
    if (mode === 'checkout') return { lead: 'التوصيل،', emphasis: 'على عنوانك.', copy: 'اختَر عنوانًا واحدًا قبل مراجعة الطلب.' };
    if (mode === 'guest') return { lead: 'عناوينك،', emphasis: 'بأمان.', copy: 'سجّل دخولك حتى تحفظ عناوين التوصيل وتستخدمها في طلباتك.' };
    if (mode === 'loading') return { lead: 'نجيب آخر', emphasis: 'عناوينك.', copy: 'لحظات ونرتّبها قدامك.' };
    if (mode === 'error') return { lead: 'عناوينك،', emphasis: 'موجودة.', copy: 'صار عطل مؤقت، جرّب مرة ثانية حتى نحدّث القائمة.' };
    if (mode === 'empty') return { lead: 'خلّي الوصول،', emphasis: 'أسهل.', copy: 'أضف عنوانك الأول حتى يصير إتمام الطلب أسرع.' };
    return { lead: 'عناوينك،', emphasis: 'مرتّبة.', copy: 'احفظ أكثر من عنوان لتكمل طلبك بسرعة.' };
  };
  const heroContext = mode => {
    if (mode === 'guest') return `<div class="surface-page-context surface-page-context--static address-page-context"><span class="surface-page-context__icon">${icons.user}</span><span class="surface-page-context__copy"><small>وصول آمن</small><b>سجّل دخولك لحفظ العناوين</b></span></div>`;
    if (mode === 'loading') return `<div class="surface-page-context surface-page-context--static address-page-context"><span class="surface-page-context__icon">${icons.pin}</span><span class="surface-page-context__copy"><small>الحالة</small><b>عم نحمّل عناوين التوصيل</b></span></div>`;
    if (mode === 'error') return `<div class="surface-page-context surface-page-context--static address-page-context"><span class="surface-page-context__icon">${icons.alert}</span><span class="surface-page-context__copy"><small>الحالة</small><b>آخر نسخة موثوقة ظاهرة</b></span><span class="address-context-status address-context-status--warning">تحتاج تحديث</span></div>`;
    if (mode === 'form') return `<div class="surface-page-context surface-page-context--static address-page-context"><span class="surface-page-context__icon">${icons.plus}</span><span class="surface-page-context__copy"><small>خطوة العنوان</small><b>أدخل تفاصيل الوصول</b></span><span class="address-context-status">الموقع اختياري</span></div>`;
    if (mode === 'checkout') return `<div class="surface-page-context surface-page-context--static address-page-context"><span class="surface-page-context__icon">${icons.pin}</span><span class="surface-page-context__copy"><small>اختيار للطلب</small><b>حدّد عنوانًا قبل التأكيد</b></span><span class="address-context-status">مطلوب</span></div>`;
    if (mode === 'empty') return `<div class="surface-page-context surface-page-context--static address-page-context"><span class="surface-page-context__icon">${icons.pin}</span><span class="surface-page-context__copy"><small>حساب الزبون</small><b>ما في عناوين محفوظة بعد</b></span><span class="address-context-status">ابدأ الآن</span></div>`;
    return `<div class="surface-page-context surface-page-context--static address-page-context"><span class="surface-page-context__icon">${icons.home}</span><span class="surface-page-context__copy"><small>حساب الزبون</small><b>العناوين محفوظة لحسابك</b></span><span class="address-context-status">مؤمّن</span></div>`;
  };
  const topbar = (title = 'عناوين التوصيل', back = 'back-account', mode = 'list') => {
    const copy = heroCopy(mode);
    const backLabel = back === 'return-checkout' ? 'العودة لمراجعة الطلب' : back === 'list' ? 'العودة إلى العناوين' : 'العودة إلى حسابي';
    return `<header class="surface-page-hero surface-page-hero--generic address-page-hero address-page-hero--${mode}">
      <div class="surface-page-top"><button class="surface-top-action address-hero-action" type="button" data-action="${back}" aria-label="${backLabel}">${icons.back}</button><div class="surface-page-brand surface-page-brand--page-title"><span class="surface-page-brand__icon">${icons.pin}</span><span>${esc(title)}</span></div><span class="surface-top-action surface-top-action--static address-hero-spacer" aria-hidden="true"></span></div>
      <div class="surface-page-copy"><h1>${copy.lead} <em>${copy.emphasis}</em></h1><p>${copy.copy}</p></div>
      ${heroContext(mode)}
    </header>`;
  };

  const notice = (copy, tone = '') => `<div class="address-notice ${tone ? `address-notice--${tone}` : ''}" role="${tone === 'error' ? 'alert' : 'status'}">${tone === 'error' ? icons.alert : tone === 'success' ? icons.check : icons.pin}<span>${copy}</span></div>`;

  const handoffNavigation = (route, result, message) => {
    if (route === '/checkout' && window.SparyShopping) {
      const address = state.addresses.find(item => item.id === result?.addressId);
      if (address) window.SparyShopping.save('address', address);
      window.SparyShopping.go('pages/CUS-06-checkout/index.html', {state: address ? 'default' : 'address'});
      return;
    }
    window.dispatchEvent(new CustomEvent('spary:navigate', { detail: { route, result } }));
    state.toast = '';
    state.navigationNotice = message;
    render();
  };

  const card = address => {
    const isSelected = state.checkout && state.selectedId === address.id;
    return `<article class="address-card ${isSelected ? 'is-selected' : ''}">
      <span class="address-card__glyph">${address.label === 'البيت' ? icons.home : icons.pin}</span>
      <div class="address-card__copy">
        <h2>${esc(address.label)}</h2>
        <p>${esc(address.governorate)} · ${esc(address.area)}</p>
        <small>${esc(address.details)}</small>
      </div>
      <div class="address-card__actions">
        <button class="address-icon-button" type="button" data-action="edit" data-id="${esc(address.id)}" aria-label="تعديل عنوان ${esc(address.label)}">${icons.edit}</button>
        <button class="address-icon-button" type="button" data-action="delete" data-id="${esc(address.id)}" aria-label="حذف عنوان ${esc(address.label)}">${icons.trash}</button>
      </div>
      ${address.location ? `<span class="address-card__status">${icons.location} موقع اختياري محفوظ</span>` : ''}
      ${state.checkout ? `<button class="address-card__choose" type="button" data-action="choose" data-id="${esc(address.id)}" aria-pressed="${isSelected}">${isSelected ? `${icons.check} محدّد للطلب` : 'اختيار لهذا الطلب'}</button>` : ''}
    </article>`;
  };

  const checkoutCompletion = () => {
    if (!state.checkout) return '';
    if (state.checkoutNeedsSelection || !state.selectedId) return notice('اختيار عنوان الطلب غير مكتمل. اختر عنوانًا آخر قبل الرجوع إلى مراجعة الطلب.', 'error');
    return `<button class="address-primary" type="button" data-action="return-checkout">${icons.check} المتابعة إلى مراجعة الطلب</button>`;
  };

  const listView = () => `${topbar('عناوين التوصيل', state.checkout ? 'return-checkout' : 'back-account', state.checkout ? 'checkout' : 'list')}
    <main class="address-content">
      <section class="address-intro" aria-labelledby="address-title">
        <div><h1 id="address-title">وين تحب يوصل طلبك؟</h1><p>${state.checkout ? 'اختر عنوانًا واحدًا قبل مراجعة الطلب.' : 'احفظ أكثر من عنوان لتكمل طلبك بسرعة.'}</p></div>
        <span class="address-count" aria-label="${state.addresses.length} عناوين" dir="ltr">${state.addresses.length}</span>
      </section>
      ${state.toast ? notice(state.toast, 'success') : ''}
      ${state.navigationNotice ? notice(state.navigationNotice, 'success') : ''}
      <section class="address-list" aria-label="عناوين التوصيل المحفوظة">${state.addresses.map(card).join('')}</section>
      <button class="address-add" type="button" data-action="add">${icons.plus} إضافة عنوان جديد</button>
      ${checkoutCompletion()}
      ${notice('الموقع على الخريطة اختياري. أدخل المحافظة والمنطقة والعنوان التفصيلي لتتابع.')}
    </main>${state.deleteId ? deleteDialog() : ''}`;

  const emptyView = () => `${topbar('عناوين التوصيل', state.checkout ? 'cancel-checkout' : 'back-account', 'empty')}
    <main class="address-state">
      <span class="address-state__icon">${icons.pin}</span>
      <h1>لسّه ما أضفت عنوان</h1>
      <p>أضف عنوانك قبل إتمام الطلب، أو ارجع وكمّل التصفّح.</p>
      <button class="address-primary" type="button" data-action="add">${icons.plus} إضافة عنوان</button>
      <button class="address-secondary" type="button" data-action="${state.checkout ? 'cancel-checkout' : 'back-account'}">${state.checkout ? 'العودة لمراجعة الطلب' : 'العودة إلى حسابي'}</button>
    </main>`;

  const loadingView = () => `${topbar('عناوين التوصيل', 'back-account', 'loading')}
    <main class="address-content" aria-busy="true" aria-label="جارٍ تحميل العناوين">
      <section class="address-intro"><div><div class="address-skeleton__line address-skeleton__line--long"></div><div class="address-skeleton__line"></div></div></section>
      <div class="address-skeleton"><div class="address-skeleton__block"></div><div class="address-skeleton__block"></div><div class="address-skeleton__line address-skeleton__line--short"></div></div>
    </main>`;

  const errorView = () => `${topbar('عناوين التوصيل', 'back-account', 'error')}
    <main class="address-state">
      <span class="address-state__icon address-state__icon--error">${icons.alert}</span>
      <h1>ما قدرنا نجيب العناوين</h1>
      <p>تأكد من اتصالك بالإنترنت وحاول مرة ثانية. لا نعرض معلومات غير مؤكدة بدل عناوينك.</p>
      <button class="address-primary" type="button" data-action="retry">${icons.retry} إعادة المحاولة</button>
      <button class="address-secondary" type="button" data-action="back-account">العودة إلى حسابي</button>
    </main>`;

  const guestView = () => `${topbar('عناوين التوصيل', 'back-account', 'guest')}
    <main class="address-state">
      <span class="address-state__icon">${icons.user}</span>
      <h1>سجّل دخولك لحفظ العناوين</h1>
      <p>العناوين مرتبطة بحسابك حتى نستخدمها في طلباتك فقط.</p>
      <button class="address-primary" type="button" data-action="login">الدخول برقم الموبايل</button>
      <button class="address-secondary" type="button" data-action="back-account">العودة إلى حسابي</button>
      ${state.navigationNotice ? notice(state.navigationNotice, 'success') : ''}
    </main>`;

  const formView = () => {
    const editing = state.editingId ? state.addresses.find(address => address.id === state.editingId) : null;
    const values = editing || state.formDraft || { label: '', governorate: 'عمّان', area: '', details: '' };
    const fieldsDisabled = state.isSaving;
    const saveDisabled = state.isSaving || state.view === 'disabled';
    return `${topbar(editing ? 'تعديل العنوان' : 'إضافة عنوان', 'list', 'form')}
      <main class="address-content">
        <section class="address-form-heading" aria-labelledby="address-form-title">
          <h1 id="address-form-title">${editing ? 'عدّل تفاصيل العنوان' : 'ضيف عنوانك بالتفصيل'}</h1>
          <p>المحافظة والمنطقة والعنوان التفصيلي مطلوبة للتوصيل. الموقع على الخريطة اختياري.</p>
        </section>
        <form class="address-form" id="address-form" novalidate>
          <label class="address-field">
            <span class="address-field__label">تسمية العنوان <span class="address-field__optional">اختياري</span></span>
            <input class="address-control" name="label" value="${esc(values.label)}" placeholder="مثل: البيت أو الشغل" maxlength="24" ${fieldsDisabled ? 'disabled' : ''}>
          </label>
          <label class="address-field ${state.formError ? 'has-error' : ''}">
            <span class="address-field__label">المحافظة</span>
            <select class="address-control" name="governorate" required aria-required="true" aria-invalid="${state.formError}" aria-describedby="${state.formError ? 'governorate-error' : ''}" ${fieldsDisabled ? 'disabled' : ''}>
              <option value="عمّان" ${values.governorate === 'عمّان' ? 'selected' : ''}>عمّان</option>
              <option value="إربد" ${values.governorate === 'إربد' ? 'selected' : ''}>إربد</option>
              <option value="الزرقاء" ${values.governorate === 'الزرقاء' ? 'selected' : ''}>الزرقاء</option>
            </select>
            <span class="address-field__error" id="governorate-error">اختر المحافظة لتتابع.</span>
          </label>
          <label class="address-field ${state.formError ? 'has-error' : ''}">
            <span class="address-field__label">المنطقة</span>
            <input class="address-control" name="area" value="${esc(values.area)}" placeholder="مثل: الجبيهة" required aria-required="true" aria-invalid="${state.formError}" aria-describedby="${state.formError ? 'area-error' : ''}" ${fieldsDisabled ? 'disabled' : ''}>
            <span class="address-field__error" id="area-error">اكتب المنطقة حتى نعرف جهة التوصيل.</span>
          </label>
          <label class="address-field ${state.formError ? 'has-error' : ''}">
            <span class="address-field__label">العنوان التفصيلي</span>
            <textarea class="address-control address-control--textarea" name="details" placeholder="بناية، شارع، طابق، وأقرب معلم" required aria-required="true" aria-invalid="${state.formError}" aria-describedby="${state.formError ? 'details-error' : ''}" ${fieldsDisabled ? 'disabled' : ''}>${esc(values.details)}</textarea>
            <span class="address-field__error" id="details-error">أضف التفاصيل التي يحتاجها مندوب التوصيل.</span>
          </label>
          <section class="address-location ${state.locationDenied ? 'is-denied' : ''}" aria-label="الموقع على الخريطة اختياري">
            <div class="address-location__head"><span class="address-location__icon">${icons.location}</span><span class="address-location__copy"><b>الموقع على الخريطة</b><span>${state.locationSelected ? 'تم حفظ موقع المعاينة مع العنوان.' : 'اختياري لتحسين دقة الوصول، ولا يمنع الحفظ.'}</span></span></div>
            <button class="address-location__action ${state.locationSelected ? 'is-granted' : ''}" type="button" data-action="location" ${fieldsDisabled ? 'disabled' : ''}>${state.locationSelected ? `${icons.check} تم تحديد الموقع` : `${icons.location} تحديد الموقع اختياريًا`}</button>
            <p class="address-location__denied">لم تسمح بالموقع. أدخل العنوان يدويًا، وستظل قادرًا على الحفظ.</p>
          </section>
          ${state.view === 'disabled' ? notice('أكمل الحقول المطلوبة لتفعيل الحفظ؛ تبقى الحقول قابلة للتعديل.', 'error') : ''}
          ${state.saveError ? notice('تعذّر حفظ العنوان الآن. راجع المعلومات وحاول مرة ثانية؛ لم نفقد ما كتبته.', 'error') : ''}
          <div class="address-form__actions">
            <button class="address-primary" type="submit" ${saveDisabled ? 'disabled' : ''}>${state.isSaving ? 'جارٍ الحفظ…' : `${icons.check} حفظ العنوان`}</button>
            <button class="address-secondary" type="button" data-action="list" ${state.isSaving ? 'disabled' : ''}>إلغاء</button>
          </div>
        </form>
      </main>`;
  };

  const deleteDialog = () => {
    const target = state.addresses.find(address => address.id === state.deleteId);
    if (!target) return '';
    return `<div class="address-dialog-backdrop" role="presentation"><section class="address-dialog" role="dialog" aria-modal="true" aria-labelledby="delete-title" aria-describedby="delete-copy"><h2 id="delete-title">حذف عنوان ${esc(target.label)}؟</h2><p id="delete-copy">لن يظهر هذا العنوان عند إتمام الطلب بعد الحذف. يمكنك إلغاؤه الآن إذا لم تكن متأكدًا.</p><div class="address-dialog__actions"><button class="address-secondary" type="button" data-action="cancel-delete">إلغاء</button><button class="address-primary address-dialog__delete" type="button" data-action="confirm-delete">حذف العنوان</button></div></section></div>`;
  };

  const render = () => {
    let surface = listView();
    if (state.view === 'empty') surface = emptyView();
    if (state.view === 'loading') surface = loadingView();
    if (state.view === 'error') surface = errorView();
    if (state.view === 'guest') surface = guestView();
    if (['form', 'edit', 'location-denied', 'disabled', 'saving', 'save-error'].includes(state.view)) surface = formView();
    app.innerHTML = `${sprite}<div class="address-shell">${surface}</div>`;
    if (state.deleteId) app.querySelector('[data-action="cancel-delete"]')?.focus();
  };

  const toList = () => {
    state.view = state.addresses.length ? (state.checkout ? 'checkout' : 'default') : 'empty';
    state.editingId = null;
    state.formError = false;
    state.formDraft = null;
    state.saveError = false;
    state.locationDenied = false;
    state.isSaving = false;
    render();
  };

  app.addEventListener('click', event => {
    const control = event.target.closest('[data-action]');
    if (!control) return;
    const action = control.dataset.action;
    const id = control.dataset.id;
    if (action === 'add') { state.view = 'form'; state.editingId = null; state.formDraft = null; state.formError = false; state.saveError = false; state.toast = ''; render(); }
    if (action === 'edit') { state.view = 'edit'; state.editingId = id; state.formDraft = null; state.formError = false; state.saveError = false; state.toast = ''; render(); }
    if (action === 'delete') { state.deleteId = id; state.focusReturnSelector = `[data-action="delete"][data-id="${id}"]`; render(); }
    if (action === 'cancel-delete') { state.deleteId = null; render(); app.querySelector(state.focusReturnSelector)?.focus(); }
    if (action === 'confirm-delete') { const removed = state.deleteId; state.addresses = state.addresses.filter(address => address.id !== removed); state.deleteId = null; if (state.checkout && state.selectedId === removed) { state.selectedId = null; state.checkoutNeedsSelection = true; } state.toast = 'تم حذف العنوان من المعاينة.'; state.focusAfterDelete = state.addresses[0] ? `[data-action="delete"][data-id="${state.addresses[0].id}"]` : '[data-action="add"]'; toList(); app.querySelector(state.focusAfterDelete)?.focus(); }
    if (action === 'choose') { state.selectedId = id; state.checkoutNeedsSelection = false; state.toast = 'تم اختيار العنوان للطلب الحالي.'; render(); }
    if (action === 'location') { state.locationDenied = !state.locationDenied; state.locationSelected = !state.locationDenied; state.view = state.locationDenied ? 'location-denied' : 'form'; render(); }
    if (action === 'list' || action === 'back') { toList(); }
    if (action === 'retry') { state.view = state.addresses.length ? 'default' : 'empty'; render(); }
    if (action === 'login') { handoffNavigation('/auth/phone', { returnTo: '/account/addresses' }, 'سيعيد تدفق الدخول المستخدم إلى عناوين التوصيل بعد التحقق.'); }
    if (action === 'back-account') {
      if (new URLSearchParams(location.search).get('from') === 'account') { window.history.back(); return; }
      handoffNavigation('/account', null, 'الوجهة التالية: حسابي.');
    }
    if (action === 'cancel-checkout') { handoffNavigation('/checkout', { addressId: null }, 'ستعود إلى مراجعة الطلب بدون عنوان محدّد.'); }
    if (action === 'return-checkout') { if (!state.selectedId) { state.toast = 'اختر عنوانًا قبل الرجوع إلى مراجعة الطلب.'; render(); return; } handoffNavigation('/checkout', { addressId: state.selectedId }, 'تم إرسال العنوان المختار إلى مراجعة الطلب.'); }
  });

  app.addEventListener('submit', event => {
    if (event.target.id !== 'address-form') return;
    event.preventDefault();
    const form = new FormData(event.target);
    const area = String(form.get('area') || '').trim();
    const details = String(form.get('details') || '').trim();
    state.formDraft = { label: String(form.get('label') || '').trim(), governorate: String(form.get('governorate') || 'عمّان'), area, details };
    if (!area || !details) { state.formError = true; render(); return; }
    if (state.forceSaveError) { state.forceSaveError = false; state.saveError = true; state.view = 'form'; render(); return; }
    state.saveError = false;
    state.isSaving = true;
    state.view = 'saving';
    render();
    window.setTimeout(() => {
      const address = {
        id: state.editingId || `address-${Date.now()}`,
        label: state.formDraft.label || 'عنوان جديد',
        governorate: state.formDraft.governorate,
        area,
        details,
        location: state.locationSelected
      };
      if (state.editingId) state.addresses = state.addresses.map(item => item.id === state.editingId ? address : item);
      else state.addresses = [...state.addresses, address];
      state.toast = state.editingId ? 'تم تعديل عنوان التوصيل.' : 'تم حفظ عنوان التوصيل.';
      toList();
    }, 480);
  });

  app.addEventListener('input', event => {
    const form = event.target.closest('#address-form');
    if (!form || state.view !== 'disabled') return;
    const submit = form.querySelector('[type="submit"]');
    const canSave = Boolean(form.elements.area.value.trim() && form.elements.details.value.trim());
    if (submit) submit.disabled = !canSave;
  });

  app.addEventListener('keydown', event => {
    if (!state.deleteId) return;
    if (event.key === 'Escape') { event.preventDefault(); state.deleteId = null; render(); app.querySelector(state.focusReturnSelector)?.focus(); return; }
    if (event.key !== 'Tab') return;
    const controls = [...app.querySelectorAll('.address-dialog button')];
    if (!controls.length) return;
    const first = controls[0];
    const last = controls[controls.length - 1];
    if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
    else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
  });

  render();
})();
