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

  const query=new URLSearchParams(location.search);
  const book=window.retailAddresses;
  const flow=window.SparyShopping;
  const guest=!book.allowed();
  let initialState=guest?'guest':query.get('state') || 'default';
  let saved,initialChoice;
  try { saved=book.book();initialChoice=book.selected()?.id || null; }
  catch {saved={rows:[],fresh:true};initialState='error';}
  const cached=initialState==='cached-error' || initialState==='error' && !saved.fresh && saved.rows.length>0;
  const esc=value=>String(value??'').replace(/[&<>"']/g,character=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[character]));
  const state={
    view:cached?'default':initialState==='default' && !saved.rows.length?'empty':initialState,
    addresses:initialState==='empty'?[]:saved.rows,
    selectedId:initialState==='empty'?null:initialChoice,
    editingId:initialState==='edit'?'work':null,
    errors:{},formDraft:initialState==='save-error'?{...saved.rows[0]}:null,
    saveError:initialState==='save-error',forceSaveError:initialState==='save-error',
    locationDenied:initialState==='location-denied',
    locationSelected:initialState==='edit' && !!saved.rows.find(row=>row.id==='work')?.location,
    deleteId:initialState==='delete' && saved.rows.some(row=>row.id==='work')?'work':null,
    toast:initialState==='success'?'تم حفظ عنوان التوصيل.':'',
    checkout:!guest && (initialState==='checkout' || query.get('from')==='CUS-06'),
    navigationNotice:'',cached,isSaving:initialState==='saving'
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
    if (mode === 'error') return { lead: 'تعذّر تحميل', emphasis: 'العناوين.', copy: 'صار عطل مؤقت، جرّب مرة ثانية حتى نحدّث القائمة.' };
    if (mode === 'empty') return { lead: 'خلّي الوصول،', emphasis: 'أسهل.', copy: 'أضف عنوانك الأول حتى يصير إتمام الطلب أسرع.' };
    return { lead: 'عناوينك،', emphasis: 'مرتّبة.', copy: 'احفظ أكثر من عنوان لتكمل طلبك بسرعة.' };
  };
  const heroContext = mode => {
    if (mode === 'guest') return `<div class="surface-page-context surface-page-context--static address-page-context"><span class="surface-page-context__icon">${icons.user}</span><span class="surface-page-context__copy"><small>وصول آمن</small><b>سجّل دخولك لحفظ العناوين</b></span></div>`;
    if (mode === 'loading') return `<div class="surface-page-context surface-page-context--static address-page-context"><span class="surface-page-context__icon">${icons.pin}</span><span class="surface-page-context__copy"><small>الحالة</small><b>عم نحمّل عناوين التوصيل</b></span></div>`;
    if (mode === 'error') return `<div class="surface-page-context surface-page-context--static address-page-context"><span class="surface-page-context__icon">${icons.alert}</span><span class="surface-page-context__copy"><small>الحالة</small><b>لم تُحمّل القائمة</b></span><span class="address-context-status address-context-status--warning">تحتاج تحديث</span></div>`;
    if (mode === 'form') return `<div class="surface-page-context surface-page-context--static address-page-context"><span class="surface-page-context__icon">${icons.plus}</span><span class="surface-page-context__copy"><small>خطوة العنوان</small><b>أدخل تفاصيل الوصول</b></span><span class="address-context-status">الموقع اختياري</span></div>`;
    if (mode === 'checkout') return `<div class="surface-page-context surface-page-context--static address-page-context"><span class="surface-page-context__icon">${icons.pin}</span><span class="surface-page-context__copy"><small>اختيار للطلب</small><b>حدّد عنوانًا قبل التأكيد</b></span><span class="address-context-status">مطلوب</span></div>`;
    if (mode === 'empty') return `<div class="surface-page-context surface-page-context--static address-page-context"><span class="surface-page-context__icon">${icons.pin}</span><span class="surface-page-context__copy"><small>حساب الزبون</small><b>ما في عناوين محفوظة بعد</b></span><span class="address-context-status">ابدأ الآن</span></div>`;
    return `<div class="surface-page-context surface-page-context--static address-page-context"><span class="surface-page-context__icon">${icons.home}</span><span class="surface-page-context__copy"><small>حساب الزبون</small><b>العناوين محفوظة لحسابك</b></span><span class="address-context-status">مؤمّن</span></div>`;
  };
  const topbar = (title = 'عناوين التوصيل', back = 'back-account', mode = 'list') => {
    const copy = heroCopy(mode);
    const backLabel = back === 'cancel-checkout' ? 'العودة لمراجعة الطلب' : back === 'list' ? 'العودة إلى العناوين' : 'العودة إلى حسابي';
    return `<header class="surface-page-hero surface-page-hero--generic address-page-hero address-page-hero--${mode}">
      <div class="surface-page-top"><button class="surface-top-action address-hero-action" type="button" data-action="${back}" aria-label="${backLabel}">${icons.back}</button><div class="surface-page-brand surface-page-brand--page-title"><span class="surface-page-brand__icon">${icons.pin}</span><span>${esc(title)}</span></div><span class="surface-top-action surface-top-action--static address-hero-spacer" aria-hidden="true"></span></div>
      <div class="surface-page-copy"><h1>${copy.lead} <em>${copy.emphasis}</em></h1><p>${copy.copy}</p></div>
      ${heroContext(mode)}
    </header>`;
  };

  const notice = (copy, tone = '') => `<div class="address-notice ${tone ? `address-notice--${tone}` : ''}" role="${tone === 'error' ? 'alert' : 'status'}">${tone === 'error' ? icons.alert : tone === 'success' ? icons.check : icons.pin}<span>${copy}</span></div>`;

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
    if (!state.selectedId) return notice('اختيار عنوان الطلب غير مكتمل. اختر عنوانًا آخر قبل الرجوع إلى مراجعة الطلب.', 'error');
    return `<button class="address-primary" type="button" data-action="return-checkout">${icons.check} المتابعة إلى مراجعة الطلب</button>`;
  };

  const listView = () => `${topbar('عناوين التوصيل', state.checkout ? 'cancel-checkout' : 'back-account', state.checkout ? 'checkout' : 'list')}
    <main class="address-content">
      <section class="address-intro" aria-labelledby="address-title">
        <div><h1 id="address-title">وين تحب يوصل طلبك؟</h1><p>${state.checkout ? 'اختر عنوانًا واحدًا قبل مراجعة الطلب.' : 'احفظ أكثر من عنوان لتكمل طلبك بسرعة.'}</p></div>
        <span class="address-count" aria-label="${state.addresses.length} عناوين" dir="ltr">${state.addresses.length}</span>
      </section>
      ${state.toast ? notice(state.toast, 'success') : ''}
      ${state.navigationNotice ? notice(state.navigationNotice, 'error') : ''}
      ${state.cached?`<div class="ad-cached">${notice('تعذّر تحديث العناوين. هذه آخر نسخة محفوظة في التبويب.')}<button type="button" data-action="retry" class="address-secondary">إعادة المحاولة</button></div>`:''}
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
      ${state.navigationNotice ? notice(state.navigationNotice, 'error') : ''}
    </main>`;

  const formView = () => {
    const editing = state.editingId ? state.addresses.find(address => address.id === state.editingId) : null;
    const values = state.formDraft || editing || { label: '', governorate: 'عمّان', area: '', details: '' };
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
          <label class="address-field ${Boolean(state.errors.governorate) ? 'has-error' : ''}">
            <span class="address-field__label">المحافظة</span>
            <select class="address-control" name="governorate" required aria-required="true" aria-invalid="${Boolean(state.errors.governorate)}" aria-describedby="${Boolean(state.errors.governorate) ? 'governorate-error' : ''}" ${fieldsDisabled ? 'disabled' : ''}>
              <option value="عمّان" ${values.governorate === 'عمّان' ? 'selected' : ''}>عمّان</option>
              <option value="إربد" ${values.governorate === 'إربد' ? 'selected' : ''}>إربد</option>
              <option value="الزرقاء" ${values.governorate === 'الزرقاء' ? 'selected' : ''}>الزرقاء</option>
            </select>
            <span class="address-field__error" id="governorate-error">اختر المحافظة لتتابع.</span>
          </label>
          <label class="address-field ${Boolean(state.errors.area) ? 'has-error' : ''}">
            <span class="address-field__label">المنطقة</span>
            <input class="address-control" name="area" value="${esc(values.area)}" placeholder="مثل: الجبيهة" required aria-required="true" aria-invalid="${Boolean(state.errors.area)}" aria-describedby="${Boolean(state.errors.area) ? 'area-error' : ''}" ${fieldsDisabled ? 'disabled' : ''}>
            <span class="address-field__error" id="area-error">اكتب المنطقة حتى نعرف جهة التوصيل.</span>
          </label>
          <label class="address-field ${Boolean(state.errors.details) ? 'has-error' : ''}">
            <span class="address-field__label">العنوان التفصيلي</span>
            <textarea class="address-control address-control--textarea" name="details" placeholder="بناية، شارع، طابق، وأقرب معلم" required aria-required="true" aria-invalid="${Boolean(state.errors.details)}" aria-describedby="${Boolean(state.errors.details) ? 'details-error' : ''}" ${fieldsDisabled ? 'disabled' : ''}>${esc(values.details)}</textarea>
            <span class="address-field__error" id="details-error">أضف التفاصيل التي يحتاجها مندوب التوصيل.</span>
          </label>
          <section class="address-location ${state.locationDenied ? 'is-denied' : ''}" aria-label="الموقع على الخريطة اختياري">
            <div class="address-location__head"><span class="address-location__icon">${icons.location}</span><span class="address-location__copy"><b>الموقع على الخريطة</b><span>${state.locationSelected ? 'موقع هذا العنوان محدد في المعاينة.' : 'اختياري لتحسين دقة الوصول، ولا يمنع الحفظ.'}</span></span></div>
            <button class="address-location__action ${state.locationSelected ? 'is-granted' : ''}" type="button" data-action="location" ${fieldsDisabled ? 'disabled' : ''}>${state.locationSelected ? `${icons.check} تحديث الموقع` : `${icons.location} تحديد الموقع`}</button>
            ${state.locationSelected?`<button type="button" class="address-secondary" data-action="clear-location">إزالة الموقع من العنوان</button>`:''}
            <p class="address-location__denied">لم يُمنح الإذن. ${state.locationSelected?'بقي الموقع السابق. ':''}يمكنك الحفظ يدويًا أو إعادة المحاولة.</p>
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
    state.cached=false;
    state.view = state.addresses.length ? (state.checkout ? 'checkout' : 'default') : 'empty';
    state.editingId = null;
    state.errors = {};
    state.locationSelected=false;
    state.formDraft = null;
    state.saveError = false;
    state.locationDenied = false;
    state.isSaving = false;
    render();
  };

  const retainDraft=form=>{state.formDraft=Object.fromEntries(new FormData(form));};
  function visitCheckout(confirm) {
    if(confirm && !state.selectedId)return;
    if(confirm){
      try {book.store(state.addresses,state.selectedId);}
      catch {state.navigationNotice='تعذّر حفظ الاختيار. حاول مجددًا.';render();return;}
    }
    location.replace(flow.url('pages/CUS-06-checkout/index.html',{state:!confirm && query.get('returnTo')==='address'?'address':'default',role:'customer',mode:'customer'}));
  }
  function openForm(id) {
    const row=state.addresses.find(item=>item.id===id);
    Object.assign(state,{view:row?'edit':'form',editingId:row?.id || null,formDraft:null,errors:{},locationSelected:!!row?.location,
      locationDenied:false,saveError:false,toast:'',navigationNotice:''});
    render();
    app.querySelector('[name=label]')?.focus();
  }
  function remove() {
    const rows=state.addresses.filter(row=>row.id!==state.deleteId);
    try {book.store(rows);}
    catch {state.deleteId=null;state.navigationNotice='تعذّر الحذف. العنوان ما زال محفوظًا.';render();return;}
    if(state.selectedId===state.deleteId)state.selectedId=null;
    state.addresses=rows;state.deleteId=null;
    state.toast='تم حذف العنوان.';
    toList();
    app.querySelector('[data-action=delete],[data-action=add]')?.focus();
  }
  function logout(){
    if(book.allowed())return;
    Object.assign(state,{view:'guest',addresses:[],formDraft:null,deleteId:null,selectedId:null,checkout:false,navigationNotice:''});
    render();
  }
  app.addEventListener('click',event=>{
    const control=event.target.closest('[data-action]');
    if(!control || state.isSaving)return;
    const {action,id}=control.dataset;
    if(action==='login'){
      flow.go('index.html',{screen:'auth',from:'addresses',state:'phone',frame:1,role:'customer',mode:'customer',persona:'guest'});
      return;
    }
    if(action==='back-account'){
      if(query.get('from')==='account' && history.length>1)history.back();
      else flow.go('index.html',{screen:'account',frame:1,role:'customer',mode:'customer',persona:book.allowed()?undefined:'guest'});
      return;
    }
    if(!book.allowed())return logout();
    if(action==='add' || action==='edit')openForm(id);
    if(action==='delete'){state.deleteId=id;state.focusReturnSelector=`[data-action=delete][data-id="${id}"]`;render();}
    if(action==='cancel-delete'){state.deleteId=null;render();app.querySelector(state.focusReturnSelector || '[data-action=delete]')?.focus();}
    if(action==='confirm-delete')remove();
    if(action==='choose'){
      state.selectedId=id;state.toast='اخترت العنوان لهذا الطلب. اضغط متابعة لاعتماده.';render();
      app.querySelector(`[data-action=choose][data-id="${id}"]`)?.focus();
    }
    if(action==='location' || action==='clear-location'){
      retainDraft(app.querySelector('form'));
      if(action==='clear-location'){state.locationSelected=false;state.locationDenied=false;}
      else {state.locationDenied=!state.locationDenied;if(!state.locationDenied)state.locationSelected=true;}
      render();app.querySelector('[data-action=location]')?.focus();
    }
    if(action==='list'||action==='back'){
      const target=state.editingId?`[data-action=edit][data-id="${state.editingId}"]`:'[data-action=add]';
      toList();app.querySelector(target)?.focus();
    }
    if(action==='retry'){
      try {state.addresses=book.book().rows;state.selectedId=book.selected()?.id||null;}
      catch {state.view='error';render();return;}
      state.cached=false;toList();
    }
    if(action==='return-checkout'||action==='cancel-checkout')visitCheckout(action==='return-checkout');
  });
  app.addEventListener('submit',event=>{
    if(event.target.id!=='address-form')return;
    event.preventDefault();
    if(state.isSaving || !book.allowed())return;
    retainDraft(event.target);
    const fields=Object.fromEntries(Object.entries(state.formDraft).map(([key,value])=>[key,value.trim()]));
    const missing=['governorate','area','details'].filter(key=>!fields[key]);
    state.errors=Object.fromEntries(missing.map(key=>[key,true]));
    state.saveError=false;
    if(missing.length){render();app.querySelector('[aria-invalid=true]')?.focus();return;}
    const address={...fields,id:state.editingId || 'address-'+Date.now(),label:fields.label || 'عنوان جديد',location:state.locationSelected};
    const rows=state.editingId?state.addresses.map(row=>row.id===state.editingId?address:row):[...state.addresses,address];
    try {
      if(state.forceSaveError)throw Error();
      book.store(rows);
    } catch {
      state.forceSaveError=false;state.saveError=true;state.view='form';render();app.querySelector('[type=submit]')?.focus();return;
    }
    state.addresses=rows;
    state.toast=state.editingId?'تم تعديل عنوان التوصيل.':'تم حفظ عنوان التوصيل.';
    toList();
    app.querySelector(`[data-action=${state.checkout?'choose':'edit'}][data-id="${address.id}"]`)?.focus();
  });
  app.addEventListener('input',event=>{
    const form=event.target.form;
    if(!form)return;
    if(event.target.value.trim()){
      delete state.errors[event.target.name];
      event.target.removeAttribute('aria-invalid');
      event.target.closest('label')?.classList.remove('has-error');
    }
    if(state.view==='disabled')form.querySelector('[type=submit]').disabled=!form.elements.area.value.trim()||!form.elements.details.value.trim();
  });
  document.addEventListener('spary:rolechange',logout);
  window.addEventListener('pageshow',event=>{if(event.persisted && book.allowed())location.reload();});
  app.addEventListener('keydown', event => {
    if (!state.deleteId) return;
    if (event.key === 'Escape') { event.preventDefault(); state.deleteId = null; render(); app.querySelector(state.focusReturnSelector || '[data-action=delete]')?.focus(); return; }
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
