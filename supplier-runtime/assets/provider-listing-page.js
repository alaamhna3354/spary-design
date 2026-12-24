(() => {
  const app = document.querySelector('#provider-listing-app');
  if (!app) return;

  const params = new URLSearchParams(location.search);
  const mode = params.get('mode') === 'edit' ? 'edit' : 'new';
  const requestedState = params.get('state') || 'default';
  const validStates = ['default', 'preview', 'validation', 'saved', 'published', 'loading', 'offline', 'error', 'expired', 'unauthorized'];
  let state = validStates.includes(requestedState) ? requestedState : 'default';
  let toastTimer;

  const icon = (name, className = 'provider-icon') => {
    const paths = {
      back: '<path d="M9 5l7 7-7 7"/>',
      check: '<path d="m5 12 4.2 4.2L19 6.5"/>',
      image: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="8" cy="9" r="1.3"/><path d="m4 17 4.7-4.5 3.4 3 2.3-2.1L20 18"/>',
      pin: '<path d="M12 21s6-5.2 6-11a6 6 0 1 0-12 0c0 5.8 6 11 6 11Z"/><circle cx="12" cy="10" r="2"/>',
      service: '<path d="m14.8 6.2 3-3 3 3-3 3M13 8l-7.8 7.8a2.1 2.1 0 0 0 3 3L16 11"/><path d="M5 5h4M5 9h2M19 17h-4"/>',
      arrow: '<path d="M15 5l-7 7 7 7"/>',
      phone: '<path d="M6.5 3.5 9 3l2 4-2 1.6c1 2.1 2.3 3.4 4.4 4.4L15 11l4 2 .5 2.5c.2 1.1-.5 2.2-1.6 2.6-1.4.5-3.1-.1-4.7-1.1a16.2 16.2 0 0 1-6.2-6.2C6 9.2 5.4 7.5 5.9 6.1c.4-1.1 1.5-1.8 2.6-1.6"/>',
      info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>',
      alert: '<path d="M12 4 21 20H3L12 4Z"/><path d="M12 9v4M12 17h.01"/>',
      wifi: '<path d="M3 8a14 14 0 0 1 18 0M6 12a9.5 9.5 0 0 1 12 0M9.5 16a5 5 0 0 1 5 0M12 20h.01"/><path d="M4 4 20 20"/>',
      lock: '<rect x="4" y="10" width="16" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>',
      draft: '<path d="m4 16 8.8-8.8 4 4L8 20H4v-4Z"/><path d="m14.5 6.5 1.4-1.4a2 2 0 0 1 2.8 0l.2.2a2 2 0 0 1 0 2.8l-1.1 1.1"/>',
      eye: '<path d="M2.5 12s3.5-6 9.5-6 9.5 6 9.5 6-3.5 6-9.5 6-9.5-6-9.5-6Z"/><circle cx="12" cy="12" r="2.5"/>',
      whatsapp: '<path d="M20.5 11.5a8.5 8.5 0 0 1-12.8 7.3L3.5 20l1.2-4.1A8.5 8.5 0 1 1 20.5 11.5Z"/><path d="M8.2 8.7c.2-.4.4-.5.8-.5h.6c.2 0 .4.1.5.4l.7 1.6c.1.2.1.4-.1.6l-.5.7c.6 1.1 1.4 1.8 2.6 2.4l.6-.6c.2-.2.4-.2.7-.1l1.5.7c.3.1.4.3.3.6-.2.8-.7 1.2-1.4 1.2-2.1 0-5.7-3.2-6.5-5.5-.2-.6-.2-1 .2-1.5Z"/>'
    };
    return `<svg class="${className}" viewBox="0 0 24 24" aria-hidden="true">${paths[name] || paths.info}</svg>`;
  };

  const topbar = () => `<header class="provider-topbar"><button class="provider-icon-button provider-topbar__back" type="button" data-action="back" aria-label="رجوع">${icon('back')}</button><h1 class="provider-topbar__title">${mode === 'edit' ? 'تعديل إعلان الخدمة' : 'إعلان خدمة جديد'}</h1><span class="provider-topbar__spacer" aria-hidden="true"></span></header>`;


  const listings = window.providerListings;
  const id = params.get('id');
  const types = serviceDirectory.types.map(t=>t.label);
  const areas = serviceDirectory.areas.map(a=>a.label);
  const escape = value => String(value ?? '').replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
  const options = (items, value) => items.map(label => `<option${value === label ? ' selected' : ''}>${escape(label)}</option>`).join('');
  const initial = () => {
    const saved=listings.profile();
    const profile=saved?.status==='submitted'?saved.data:{};
    return {title:profile.title || 'ورشة الأمان لخدمات السيارات', type:profile.type || '', area:profile.area || areas[0],
      image:profile.image || '', info:profile.info || '', note:profile.note || '', location:profile.location || '', status:'draft'};
  };
  let data, original, loadingImage = false, saving = false;
  const hidden = () => data.originalStatus === 'hidden';
  const editing = () => Boolean(data.originalStatus);
  const visibility = () => hidden() ? 'سيبقى الإعلان مخفيًا بعد حفظ التعديلات.' :
    editing() ? 'ستحلّ التعديلات محل الإعلان الظاهر عند حفظها.' : 'يظهر الإعلان في الدليل خلال اشتراك الظهور الفعّال.';
  const image = () => data.image ? `<img src="${escape(data.image)}" alt="">` : icon('service');

  const preview = () => `<section class="provider-preview" aria-labelledby="provider-preview-title">
    <div class="provider-preview__heading"><h2 id="provider-preview-title">بطاقة الإعلان</h2><span>معاينة للزبون</span></div>
    <article class="provider-customer-card">
      <div class="provider-customer-card__open">
        <span class="provider-customer-card__image">${image()}${data.image ? `<i class="provider-customer-card__badge">${icon('service')}</i>` : ''}</span>
        <span class="provider-customer-card__body">
          <span class="provider-customer-card__type" data-preview-type>${escape(data.type || 'نوع الخدمة غير محدد')}</span>
          <b class="provider-customer-card__name">${escape(data.title)}</b>
          <span class="provider-customer-card__meta">${icon('pin')} <span data-preview-area>${escape(data.area)}</span></span>
          <span class="provider-customer-card__copy" data-preview-location>${escape(data.location)}</span>
        </span>
        <span class="provider-customer-card__copy" data-preview-copy>${escape(data.info)}</span>
        <span class="provider-customer-card__copy" data-preview-note>${escape(data.note)}</span>
      </div>
      <div class="provider-customer-card__actions">
        <button type="button" class="provider-customer-card__call" data-action="call">${icon('phone')} اتصال</button>
        <button type="button" class="provider-customer-card__whatsapp" data-action="whatsapp">${icon('whatsapp')} واتساب</button>
        <button type="button" class="provider-customer-card__location" data-action="location">${icon('pin')} الموقع</button>
      </div>
    </article>
    <p class="provider-field__hint">في الدليل يتواصل الزبون معك مباشرة. أزرار المعاينة لا تفتح اتصالًا أو محادثة.</p>
  </section>`;

  const form = () => `<main class="provider-content">
    <div class="provider-intro"><h2>${editing() ? (hidden() ? 'تعديل إعلان مخفي' : 'تعديل إعلان ظاهر') : 'عرّف الزبون بخدمتك'}</h2>
      <p>${data.id && data.status === 'draft' ? 'تتابع الآن مسودتك المحفوظة. ' : ''}${editing() ? visibility() : 'اختر الخدمة والمنطقة وراجع البطاقة قبل نشرها.'}</p></div>
    <section class="provider-panel provider-panel--form" aria-labelledby="provider-editor-title">
      <div class="provider-panel__head"><div><h2 id="provider-editor-title">معلومات الإعلان</h2><p class="provider-panel__helper">${escape(data.title)}</p></div>
        <span class="provider-panel__meta">${data.status === 'draft' ? 'مسودة' : hidden() ? 'مخفي' : 'ظاهر'}</span></div>
      <div class="provider-field"><label for="listing-image">صورة الإعلان</label>
        <div class="provider-media"><span class="provider-media__image">${image()}</span>
          <span class="provider-media__copy"><b>صورة الورشة أو الخدمة</b><span>صورة واضحة تساعد الزبون على التعرّف عليك.</span></span>
          <input hidden type="file" id="listing-image" accept="image/jpeg,image/png,image/webp">
          <button class="provider-media__button" type="button" data-action="media">${data.image ? 'تبديل' : 'اختيار صورة'}</button></div></div>
      <div class="provider-field${state === 'validation' ? ' provider-field--error' : ''}"><label for="listing-type">نوع الخدمة</label>
        <select id="listing-type" required aria-invalid="${state === 'validation'}" aria-describedby="type-hint"><option value="">اختر نوع الخدمة</option>${options(types, data.type)}</select>
        <span class="provider-field__hint" id="type-hint">${state === 'validation' ? 'اختر نوع الخدمة قبل النشر.' : ''}</span></div>
      <div class="provider-field"><label for="listing-area">المنطقة</label><select id="listing-area">${options(areas, data.area)}</select></div>
      <div class="provider-field"><label for="listing-location">الموقع الدقيق (اختياري)</label>
        <input id="listing-location" value="${escape(data.location)}" placeholder="الشارع أو أقرب معلم"></div>
      <div class="provider-field"><label for="listing-info">معلومات مختصرة</label><textarea id="listing-info" placeholder="صف الخدمة التي تقدمها…">${escape(data.info)}</textarea></div>
      <div class="provider-field"><label for="listing-note">نص إضافي</label><textarea id="listing-note" placeholder="أوقات العمل أو تفاصيل تساعد الزبون…">${escape(data.note)}</textarea></div>
    </section>
    ${preview()}
    <p class="provider-field__hint">تحفظ المسودة في هذا التبويب فقط حتى إغلاقه.${editing() ? ' يبقى الإعلان الحالي كما هو.' : ''}</p>
    <div class="provider-actions"><button class="provider-secondary" type="button" data-action="save">حفظ كمسودة</button>
      <button class="provider-primary" type="button" data-action="preview">معاينة الإعلان ${icon('eye')}</button></div>
  </main>`;

  const review = () => `<main class="provider-content">
    <div class="provider-intro"><h2>${editing() ? 'مراجعة التعديلات' : 'مراجعة قبل النشر'}</h2><p>${visibility()}</p></div>
    ${preview()}
    <p class="provider-field__hint">تُحفظ التغييرات في هذا التبويب فقط حتى إغلاقه.</p>
    <div class="provider-actions"><button class="provider-secondary" type="button" data-action="edit">تعديل البيانات</button>
      <button class="provider-primary" type="button" data-action="publish">${editing() ? 'حفظ التعديلات' : 'نشر الإعلان'} ${icon('check')}</button></div>
  </main>`;

  const notices = {
    unauthorized:['lock', 'لا تملك صلاحية تعديل الإعلان', 'محرّر الإعلان متاح لصاحب الإعلان فقط.', 'حسابي', 'account'],
    expired:['lock', 'النشر متوقف مؤقتًا', 'انتهى اشتراك الظهور. راجع اشتراكك قبل المتابعة.', 'مراجعة الاشتراك', 'subscription'],
    offline:['wifi', 'أنت غير متصل الآن', 'أعد المحاولة عند عودة الشبكة.', 'إعادة المحاولة', 'retry'],
    error:['alert', 'تعذّر فتح الإعلان', 'أعد المحاولة أو ارجع إلى إعلاناتك.', 'إعادة المحاولة', 'retry'],
    missing:['alert', 'تعذّر العثور على الإعلان', 'افتح الإعلان المطلوب من قائمة إعلاناتك.'],
    leave:['info', 'توجد تعديلات غير محفوظة', 'احفظ مسودة لمتابعتها لاحقًا أو ارجع إلى التحرير.', 'حفظ كمسودة', 'save']
  };
  function notice() {
    const [symbol, title, copy, primary, action] = notices[state];
    return `<main class="provider-content"><section class="provider-state-panel">
      <span class="provider-state-icon">${icon(symbol)}</span><h2>${title}</h2><p>${copy}</p>
      <div class="provider-state-panel__actions">
        ${primary ? `<button class="provider-primary" type="button" data-action="${action}">${primary}</button>` : ''}
        ${state === 'leave' ? '<button class="provider-secondary" type="button" data-action="edit">متابعة التحرير</button>' : ''}
        <button class="provider-secondary" type="button" data-action="space">${state === 'leave' ? 'مغادرة دون حفظ' : 'العودة لمساحة المزوّد'}</button>
      </div>
    </section></main>`;
  }

  const focus = selector => {
    const el = app.querySelector(selector);
    el?.focus({preventScroll:true});
    el?.scrollIntoView({block:'center'});
  };
  function render(target = '') {
    clearTimeout(toastTimer);
    const content = state === 'loading' ? '<div class="provider-skeleton" aria-busy="true" aria-label="جارٍ تحميل محرر الإعلان"><span class="provider-skeleton__line"></span><span class="provider-skeleton__row"></span></div>'
      : notices[state] ? notice() : state === 'preview' ? review() : form();
    app.innerHTML = `<div class="provider-shell provider-shell--child">${topbar()}${content}<div class="provider-toast" role="status" hidden></div></div>`;
    if (target) focus(target);
    else {
      const heading = app.querySelector('h2');
      if (heading) {
        heading.tabIndex = -1;
        heading.focus({preventScroll:true});
      }
      app.scrollTop = 0;
    }
  }
  function say(message) {
    const box = app.querySelector('.provider-toast');
    clearTimeout(toastTimer);
    box.hidden = false;
    box.textContent = message;
    toastTimer = setTimeout(() => { box.hidden = true; }, 4200);
  }

  function open() {
    if (!listings?.eligible()) state = 'unauthorized';
    else if (!['offline','error','loading'].includes(state)) {
      try { if (listings.plan().state==='expired') {state='expired';return render();} }
      catch {state='error';return render();}
      if (['listing','title','name'].some(field => params.has(field)) || (mode === 'edit' ? !id || params.getAll('id').length !== 1 : params.has('id'))) state = 'missing';
      else {
        try {
          data = id ? listings.read(id) : initial();
          if (!data) state = 'missing';
          else {
            original = JSON.stringify(data);
            if (!types.includes(data.type) || state === 'validation') data.type = '';
            if (state === 'preview' && !data.type) state = 'validation';
            if (state === 'published' || state === 'saved') state = 'default';
          }
        } catch { state = 'error'; }
      }
    }
    render();
  }

  app.addEventListener('error', event => {
    if (!event.target.matches?.('.provider-media__image img, .provider-customer-card__image img')) return;
    const slot = event.target.parentElement;
    slot.classList.add('listing-photo-fallback');
    slot.textContent = 'الصورة غير متاحة';
  }, true);

  function update(event) {
    const field = event.target.id.replace('listing-', '');
    if (!['type','area','location','info','note'].includes(field)) return;
    if (field==='area' && data.area!==event.target.value) {
      data.location='';
      app.querySelector('#listing-location').value='';
      app.querySelector('[data-preview-location]').textContent='';
    }
    data[field] = event.target.value;
    if (field === 'type' && types.includes(data.type)) {
      state = 'default';
      event.target.closest('.provider-field').classList.remove('provider-field--error');
      event.target.setAttribute('aria-invalid','false');
      app.querySelector('#type-hint').textContent = '';
    }
    app.querySelector(`[data-preview-${field === 'info' ? 'copy' : field}]`).textContent = field === 'type' && !data.type ? 'نوع الخدمة غير محدد' : data[field];
  }
  app.addEventListener('input', update);
  app.addEventListener('change', async event => {
    if (event.target.id !== 'listing-image') return update(event);
    const file = event.target.files[0];
    if (!file) return;
    loadingImage = true;
    try {
      const src=await listings.photo(file);
      if (!data) return;
      data.image = src;
      render('[data-action=media]');
    } catch { say('تعذّر قراءة الصورة. اختر صورة أخرى.'); }
    finally { loadingImage = false; }
  });

  function valid() {
    if (types.includes(data.type)) {
      if (!areas.includes(data.area)) {
        state='default'; render('#listing-area'); say('اختر منطقة الخدمة.'); return false;
      }
      if (state==='preview' && (!data.image || !data.info.trim())) {
        state='default'; render(data.image?'#listing-info':'[data-action=media]');
        say(data.image?'أضف معلومات مختصرة عن خدمتك.':'اختر صورة للورشة أو الخدمة.');
        return false;
      }
      return true;
    }
    state = 'validation';
    render('#listing-type');
    return false;
  }
  function save(draft) {
    if (!data || !listings.eligible() || saving || (!draft && (state !== 'preview' || !valid()))) return;
    saving = true;
    try {
      if (data.id && JSON.stringify(listings.read(data.id)) !== original) throw Error('تغيّر الإعلان منذ فتحه. راجع آخر تعديل في مساحة المزوّد.');
      const record = listings.save({...data, status:draft ? 'draft' : hidden() ? 'hidden' : 'published'});
      listings.finish(record.id);
    } catch (error) {
      saving = false;
      refreshSubscription();
      say(error.message);
    }
  }
  function space() {
    if (listings?.eligible() && !['unauthorized','expired','offline','loading','error'].includes(state)) return listings.finish(data?.id);
    const url = new URL('../PRO-02-provider-space/index.html', location.href);
    url.search = params.toString();
    url.searchParams.delete('id');
    url.searchParams.delete('listing');
    if (params.getAll('mode').length <= 1) url.searchParams.set('mode','provider');
    if (state === 'unauthorized') url.searchParams.set('state','unauthorized');
    if (state === 'expired') {
      url.searchParams.delete('state');
      url.searchParams.delete('plan');
    }
    location.replace(url);
  }
  app.addEventListener('click', event => {
    const button = event.target.closest('[data-action]');
    if (!button || saving) return;
    if (loadingImage) return say('انتظر حتى يكتمل تحميل الصورة.');
    switch (button.dataset.action) {
      case 'back':
        if (state === 'preview' || state === 'leave') { state = 'default'; return render(); }
        if (data && original !== JSON.stringify(data)) { state = 'leave'; return render(); }
        return space();
      case 'space': return space();
      case 'edit': state = 'default'; return render('#listing-type');
      case 'preview': if (valid()) { state = 'preview'; render(); } return;
      case 'publish': return save(false);
      case 'save': return save(true);
      case 'media': return app.querySelector('#listing-image').click();
      case 'location': return say([data.area,data.location].filter(Boolean).join(' · '));
      case 'call': return say('في دليل الخدمات يمكن للزبون الاتصال بك مباشرة.');
      case 'whatsapp': return say('في دليل الخدمات يمكن للزبون مراسلتك على واتساب.');
      case 'retry': {
        if (!navigator.onLine) return say('لا يوجد اتصال الآن.');
        const url = new URL(location.href);
        url.searchParams.delete('state');
        return location.replace(url);
      }
      case 'subscription': return location.assign(SparyRoleContext.link('../PRO-01-provider-application/index.html?from=listing'));
      case 'account': return location.assign('../SH-05-account/index.html?state=logged&from=provider-listing');
    }
  });
  document.addEventListener('spary:rolechange', event => {
    if (SparyRoleContext.has(event.detail?.role,'provider') && event.detail?.capabilities?.includes('provider')) return;
    data = original = null;
    state = 'unauthorized';
    render();
  });
  function refreshSubscription() {
    if (!data || !navigator.onLine || !listings.eligible()) return;
    try {
      if (listings.plan().state==='expired') {state='expired';render();}
    } catch { state='error';render(); }
  }
  window.addEventListener('provider-visibility-changed',refreshSubscription);
  window.addEventListener('pageshow',event=>{if(event.persisted)refreshSubscription();});
  window.addEventListener('storage',event=>{if(!event.key || event.key.startsWith('spary-provider-plan-'))refreshSubscription();});
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)refreshSubscription();});
  open();
})();
