(() => {
  'use strict';

  function mountCartPage(options = {}) {
  const params = options.params || new URLSearchParams(location.search);
  const requestedAccount = options.account || params.get('account');
  const requestedRole = options.role || params.get('role');
  const requestedState = options.state || params.get('state');
  let account = ['customer', 'merchant', 'dual'].includes(requestedAccount)
    ? requestedAccount
    : requestedRole === 'merchant' ? 'merchant' : 'customer';
  let role = account === 'merchant' ? 'merchant' : account === 'customer' ? 'customer' : requestedRole === 'merchant' ? 'merchant' : 'customer';
  let state = ['default', 'empty', 'loading', 'error', 'offline', 'guest', 'validation', 'permission'].includes(requestedState)
    ? requestedState
    : 'default';

  const defaultCustomerItems = [
    { id: 1, qty: 1 },
    { id: 2, qty: 1 },
    { id: 13, qty: 1 },
  ];
  const customerItems = window.SparyShopping?.basket(null) || (Array.isArray(options.customerItemIds)
    ? options.customerItemIds.map(id => ({ id: Number(id), qty: 1 }))
    : defaultCustomerItems);

  let merchantGroups = [
    {
      id: 'rowad',
      name: 'مؤسسة الروّاد للتوريد',
      area: 'عمّان · ماركا',
      items: [
        { id: 20, qty: 6, min: 4, tiers: [[4, 12.50], [10, 10.75], [20, 9.90]] },
        { id: 14, qty: 3, min: 3, tiers: [[3, 2.90], [12, 2.55], [24, 2.20]] },
      ],
    },
    {
      id: 'amana-wholesale',
      name: 'مستودع الأمانة للجملة',
      area: 'عمّان · سحاب',
      items: [
        { id: 11, qty: 8, min: 5, tiers: [[5, 44.00], [10, 40.50], [20, 37.80]] },
      ],
    },
  ];

  const savedSupply = window.SparyShopping?.read('supply');
  if (Array.isArray(savedSupply)) merchantGroups = savedSupply.filter(group => Array.isArray(group.items) && group.items.length);
  if (role === 'merchant' && state === 'validation' && merchantGroups[0]?.items[0]) merchantGroups[0].items[0].qty = 2;
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
  const app = options.app || $('#cart-app');
  if (!app) return null;
  const workflowSurface = options.surface === 'workflow' || app.classList.contains('cart-app--workflow');
  const assetBase = options.assetBase || '../../assets/';
  const dispatch = (action, detail = {}) => typeof options.onAction === 'function'
    && options.onAction(action, { ...detail, account, role, state }) === true;
  const safe = value => String(value).replace(/[&<>"']/g, char => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[char]));
  const format = value => Number(value).toFixed(3);
  const product = id => merchantGroups.flatMap(group => group.items).find(entry => entry.id === id)?.product || L.find(item => item.id === id);
  const productImage = item => item.pic
    ? `${assetBase}${item.pic}`
    : img(nm(item.n).img, item.bg, item.id);
  const productTitle = item => item.title || nm(item.n).name;
  const productPrice = item => lp(item);
  const mark = (size = 28) => `<svg class="cart-mark__svg" width="${size}" height="${size}" viewBox="8 8 84 84" fill="currentColor" aria-hidden="true"><path d="${MARK_PATH}"/><path d="${MARK_PATH}" transform="rotate(180 50 50)"/></svg>`;
  const icon = (name, size = 20) => name === 'minus'
    ? `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M5 12h14"/></svg>`
    : ic(name, size);
  const itemCount = items => items.reduce((sum, item) => sum + item.qty, 0);
  const customerTotal = items => items.reduce((sum, entry) => {
    const item = product(entry.id);
    return sum + (item ? productPrice(item) * entry.qty : 0);
  }, 0);
  const merchantUnitPrice = entry => entry.tiers.reduce((price, tier) => entry.qty >= tier[0] ? tier[1] : price, entry.tiers[0][1]);
  const merchantTotal = groups => groups.reduce((sum, group) => sum + group.items.reduce((groupSum, entry) => groupSum + merchantUnitPrice(entry) * entry.qty, 0), 0);
  const customerGroups = () => {
    const grouped = new Map();
    customerItems.forEach(entry => {
      const item = product(entry.id);
      if (!item) return;
      if (!grouped.has(item.tr)) grouped.set(item.tr, []);
      grouped.get(item.tr).push(entry);
    });
    return [...grouped.entries()];
  };
  const updateUrl = nextRole => {
    if (options.syncUrl === false) {
      dispatch('switch-role', { role: nextRole });
      return;
    }
    const next = new URL(location.href);
    next.searchParams.set('role', nextRole);
    next.searchParams.set('account', account);
    next.searchParams.set('state', 'default');
    history.replaceState({}, '', next);
  };

  function topbar() {
    const count = role === 'merchant' ? merchantGroups.reduce((sum, group) => sum + itemCount(group.items), 0) : itemCount(customerItems);
    const customer = role === 'customer';
    const groups = customer ? customerGroups().length : merchantGroups.length;
    const accountLabel = account === 'dual' ? (customer ? 'حساب بدورين · أتسوّق لنفسي' : 'حساب بدورين · متجري') : account === 'merchant' ? 'متجري · تاجر مقبول' : 'مساحة الزبون';
    const roleCopy = workflowSurface
      ? customer ? 'كل متجر بحصّة واضحة، والتوصيل ينحسب قبل التأكيد.' : 'راجع الكميات والحد الأدنى قبل إرسال طلب التوريد.'
      : customer ? 'راجِع القطع والتاجر والتوصيل قبل ما تكمل.' : 'كمية واضحة، سعر شريحة واضح، وقرار جاهز للمورّد.';
    const heading = workflowSurface
      ? customer ? 'سلّتك.<br><em>جاهزة تكمل.</em>' : 'عربة التوريد.<br><em>جاهزة للمراجعة.</em>'
      : customer ? 'سلّتك جاهزة.' : 'جهّز طلب التوريد.';
    return `<header class="cart-topbar cart-topbar--${role}">
      <div class="cart-topbar__row">
        <div class="cart-topbar__brand" aria-label="Spary">${LOCKUP}</div>
        <div class="cart-topbar__actions">
          <button class="cart-topbar__action" type="button" data-action="back" aria-label="رجوع">${icon('back', 20)}</button>
          ${state === 'guest' ? `<button class="cart-topbar__action" type="button" data-action="login" aria-label="تسجيل الدخول">${icon('user', 19)}</button>` : `<button class="cart-topbar__action cart-topbar__notification" type="button" data-action="notifications" aria-label="الإشعارات، 3 جديدة">${icon('bell', 19)}<span>3</span></button>`}
        </div>
      </div>
      <span class="cart-topbar__watermark" aria-hidden="true">${icon(customer ? 'cart' : 'box', 150)}</span>
      <div class="cart-topbar__copy">
        <h1>${heading}</h1>
        <p>${roleCopy}</p>
        ${workflowSurface ? '' : `<span class="cart-topbar__context">${accountLabel}</span>`}
      </div>
      <div class="cart-topbar__meta" aria-label="ملخّص السلة"><span>${count} ${customer ? 'قطع' : 'وحدات'}</span><i aria-hidden="true"></i><span>${groups} ${customer ? 'متاجر' : 'مورّدين'}</span></div>
      ${roleContext()}
    </header>`;
  }

  function roleContext() {
    if (workflowSurface && role === 'merchant') {
      return `<p class="cart-account-note cart-account-note--merchant" aria-label="عربة التوريد الخاصة بمتجرك">${icon('store', 15)}<span>عربة التوريد الخاصة بمتجرك</span></p>`;
    }
    if (account !== 'dual') {
      if (workflowSurface) return '';
      return `<p class="cart-account-note">${icon(role === 'merchant' ? 'store' : 'user', 15)}${role === 'merchant' ? 'هذه عربة التوريد الخاصة بمتجرك.' : 'هذه سلة الشراء الخاصة بحسابك.'}</p>`;
    }
    const customer = role === 'customer';
    return `<div class="cart-role-switch" role="tablist" aria-label="طريقة استخدام السلة">
      <span class="cart-role-switch__label">بدّل طريقة الاستخدام</span>
      <div class="cart-role-switch__tabs">
        <button type="button" role="tab" aria-selected="${customer}" data-action="switch-role" data-role="customer">${icon('cart', 16)}<span>أتسوّق لنفسي</span></button>
        <button type="button" role="tab" aria-selected="${!customer}" data-action="switch-role" data-role="merchant">${icon('store', 16)}<span>متجري</span></button>
      </div>
    </div>`;
  }

  function itemBadges(item) {
    const mediaTag = (kind, label, iconName) => `<span class="media-tag media-tag--${kind}">${icon(iconName, 11)}<span>${label}</span></span>`;
    return `<div class="cart-item__badges">${mediaTag(item.cond === 'new' ? 'new' : 'used', item.cond === 'new' ? 'جديدة' : 'مستعملة', item.cond === 'new' ? 'sparkle' : 'ret')}${mediaTag(item.auth === 'agency' ? 'agency' : 'trader', item.auth === 'agency' ? 'وكالة' : 'تاجر', item.auth === 'agency' ? 'shield' : 'store')}${item.special ? mediaTag('special', 'شحن خاص', 'truck') : ''}</div>`;
  }

  function customerItem(entry, readonly = false) {
    const item = product(entry.id);
    if (!item) return '';
    const lineTotal = productPrice(item) * entry.qty;
    return `<article class="cart-item ${readonly ? 'is-readonly' : ''}">
      <img class="cart-item__image" src="${productImage(item)}" alt="${safe(productTitle(item))}">
      <div class="cart-item__body">
        ${itemBadges(item)}
        <h3>${safe(productTitle(item))}</h3>
        <p>${safe(item.cars)}</p>
        <div class="cart-item__footer">
          <div class="cart-qty" aria-label="كمية ${safe(productTitle(item))}">
            <button type="button" data-action="qty" data-id="${item.id}" data-delta="1" ${readonly ? 'disabled' : ''} aria-label="زيادة الكمية">${icon('plus', 15)}</button>
            <b dir="ltr">${entry.qty}</b>
            <button type="button" data-action="qty" data-id="${item.id}" data-delta="-1" ${readonly || entry.qty <= 1 ? 'disabled' : ''} aria-label="إنقاص الكمية">${icon('minus', 15)}</button>
          </div>
          <strong class="cart-item__price"><small class="cart-item__price-label">السعر النهائي</small><span dir="ltr">${format(lineTotal)} <em>د.أ</em></span></strong>
        </div>
      </div>
      <button class="cart-item__remove" type="button" data-action="remove" data-id="${item.id}" ${readonly ? 'disabled' : ''} aria-label="إزالة ${safe(productTitle(item))}">${icon('trash', 17)}</button>
    </article>`;
  }

  function deliveryNote(storeId, sum) {
    const store = TR[storeId];
    if (!store?.free) return `<div class="cart-delivery cart-delivery--neutral"><span>${icon('truck', 16)}</span><div><b>التوصيل يُحسب حسب المنطقة</b><small>يظهر المبلغ قبل تأكيد الطلب، بعد تحديد العنوان.</small></div></div>`;
    const remaining = Math.max(0, store.free - sum);
    const progress = Math.min(100, Math.round((sum / store.free) * 100));
    return `<div class="cart-delivery cart-delivery--free">
      <div class="cart-delivery__head"><span>${icon('truck', 16)}<b>توصيل مجاني من هذا المتجر</b></span></div>
      <div class="cart-delivery__track" role="progressbar" aria-label="التقدم نحو التوصيل المجاني" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${progress}"><i style="width:${progress}%"></i></div>
      <small>${remaining ? `أضف <strong class="cart-delivery__remaining" dir="ltr">${format(remaining)} د.أ</strong> من هذا المتجر ليصبح التوصيل مجانيًا.` : 'التوصيل عن قطع هذا المتجر مجاني ضمن هذا الطلب.'}</small>
    </div>`;
  }

  function customerGroup(storeId, entries, readonly = false) {
    const store = TR[storeId];
    const sum = entries.reduce((total, entry) => {
      const item = product(entry.id);
      return total + (item ? productPrice(item) * entry.qty : 0);
    }, 0);
    return `<section class="cart-party cart-party--customer" aria-labelledby="customer-store-${storeId}">
      <header class="cart-party__header">
        <span class="cart-party__icon">${icon('store', 21)}</span>
        <div><h2 id="customer-store-${storeId}">${safe(store.name)}</h2><p>${safe(store.area)} · ${store.rating} ★</p></div>
      </header>
      <div class="cart-party__items">${entries.map(entry => customerItem(entry, readonly)).join('')}</div>
      ${deliveryNote(storeId, sum)}
      ${store.free && sum < store.free && !readonly ? `<button class="cart-link-button" type="button" data-action="continue-store" data-store="${storeId}">${icon('plus', 15)}كمّل من نفس المتجر</button>` : ''}
    </section>`;
  }

  function customerSummary(readonly = false) {
    const total = customerTotal(customerItems);
    const groups = customerGroups().length;
    const guest = state === 'guest';
    return `<section class="cart-summary" aria-labelledby="customer-summary-title">
      <div class="cart-summary__head"><h2 id="customer-summary-title">ملخّص السلة</h2><span>${groups} متاجر · طلب واحد</span></div>
      <div class="journey-price-breakdown cart-summary__rows" aria-label="تفاصيل المبلغ">
        <div class="journey-price-row"><span>إجمالي أسعار القطع</span><strong dir="ltr">${format(total)} د.أ</strong></div>
        <div class="journey-price-row"><span>رسوم التوصيل</span><b>عند تحديد العنوان</b></div>
      </div>
      <p class="journey-price-note">${icon('info', 16)}السعر النهائي لكل قطعة ظاهر على بطاقتها. إذا تحقق التوصيل المجاني من أحد المتاجر، سيظهر ذلك ضمن قسم المتجر.</p>
      <p class="cart-payment-note">${icon('cash', 17)}الدفع عند الاستلام. كل تاجر يؤكد توفر الجزء الخاص فيه قبل إرسال الطلب للتوصيل.</p>
      ${state === 'offline' ? `<div class="cart-state-note cart-state-note--offline">${icon('info', 16)}السلة المحفوظة متاحة للقراءة فقط حتى يرجع الاتصال.</div>` : ''}
      <button class="cart-primary-action" type="button" data-action="primary" ${readonly ? 'disabled' : ''}>${guest ? icon('user', 17) : ''}${guest ? 'سجّل دخولك وأكمل الطلب' : 'أكمل الطلب'}</button>
    </section>`;
  }

  function customerEmpty() {
    return `<section class="cart-state cart-state--empty" role="status"><span class="cart-state__icon">${icon('cart', 30)}</span><h2>سلتك فاضية حاليًا</h2><p>اختار القطعة من البحث أو شوف العروض، وخليها جاهزة لطلب واحد.</p><button class="cart-primary-action" type="button" data-action="browse">${icon('search', 17)}دوّر على قطعتك</button><button class="cart-secondary-action" type="button" data-action="browse-offers">شوف العروض</button></section>`;
  }

  function merchantTier(entry) {
    const activeIndex = entry.tiers.reduce((active, [from], index) => entry.qty >= from ? index : active, -1);
    const title = safe(productTitle(product(entry.id)));
    return `<div class="cart-tier-heading"><span>السعر حسب الكمية</span><small>سعر الوحدة</small></div><div class="cart-tier-list" aria-label="شرائح سعر ${title}">${entry.tiers.map(([from, price], index) => {
      const nextFrom = entry.tiers[index + 1]?.[0];
      const range = nextFrom ? `${from}–${nextFrom - 1}` : `${from}+`;
      const active = index === activeIndex;
      return `<span class="${active ? 'is-active' : ''}" ${active ? 'aria-current="true"' : ''} aria-label="${range} وحدة: ${format(price)} دينار للوحدة${active ? '، الشريحة الحالية' : ''}"><b dir="ltr">${range}</b><small dir="ltr">${format(price)} <em>د.أ/وحدة</em></small></span>`;
    }).join('')}</div>`;
  }

  function merchantItem(group, entry, readonly = false) {
    const item = product(entry.id);
    if (!item) return '';
    const valid = entry.qty >= entry.min;
    const unit = merchantUnitPrice(entry);
    return `<article class="cart-item cart-item--wholesale ${!valid ? 'has-error' : ''} ${readonly ? 'is-readonly' : ''}">
      <img class="cart-item__image" src="${productImage(item)}" alt="${safe(productTitle(item))}">
      <div class="cart-item__body">
        <div class="cart-item__badges"><span>جملة</span><span>${safe(item.brand)}</span></div>
        <h3>${safe(productTitle(item))}</h3>
        <p>${safe(item.cars)}</p>
        <div class="cart-wholesale-meta"><span>الحد الأدنى للطلب</span><b dir="ltr">${entry.min} <i dir="rtl">وحدة</i></b></div>
        ${merchantTier(entry)}
        <div class="cart-item__footer">
          <div class="cart-qty" aria-label="كمية توريد ${safe(productTitle(item))}">
            <button type="button" data-action="merchant-qty" data-group="${group.id}" data-id="${item.id}" data-delta="1" ${readonly ? 'disabled' : ''} aria-label="زيادة الكمية">${icon('plus', 15)}</button>
            <input class="cart-qty__input" type="number" inputmode="numeric" min="1" step="1" value="${entry.qty}" data-action="merchant-qty-input" data-group="${group.id}" data-id="${item.id}" ${readonly ? 'disabled' : ''} aria-label="الكمية المطلوبة من ${safe(productTitle(item))}">
            <button type="button" data-action="merchant-qty" data-group="${group.id}" data-id="${item.id}" data-delta="-1" ${readonly || entry.qty <= 1 ? 'disabled' : ''} aria-label="إنقاص الكمية">${icon('minus', 15)}</button>
          </div>
          <strong class="cart-item__price"><small class="cart-item__price-label">إجمالي الصنف</small><span dir="ltr">${format(unit * entry.qty)} <em>د.أ</em></span></strong>
        </div>
        ${!valid ? `<p class="cart-validation" role="alert">${icon('alert', 14)}زِد الكمية إلى ${entry.min} حتى يقدر المورد يستلم الصنف.</p>` : ''}
      </div>
      <button class="cart-item__remove" type="button" data-action="merchant-remove" data-group="${group.id}" data-id="${item.id}" ${readonly ? 'disabled' : ''} aria-label="إزالة ${safe(productTitle(item))}">${icon('trash', 17)}</button>
    </article>`;
  }

  function merchantGroup(group, readonly = false) {
    const invalid = group.items.some(entry => entry.qty < entry.min);
    return `<section class="cart-party cart-party--merchant ${invalid ? 'has-error' : ''}" aria-labelledby="merchant-supplier-${group.id}">
      <header class="cart-party__header">
        <span class="cart-party__icon cart-party__icon--merchant">${icon('box', 21)}</span>
        <div><h2 id="merchant-supplier-${group.id}">${safe(group.name)}</h2><p>${safe(group.area)} · مورّد</p></div>
      </header>
      <div class="cart-party__items">${group.items.map(entry => merchantItem(group, entry, readonly)).join('')}</div>
      <p class="cart-external-note">${icon('shield', 15)}التوصيل والنقص والتالف تتم متابعتها ضمن مسار Spary وشركات التوصيل المرتبطة بالتطبيق. لا يظهر تواصل مباشر.</p>
    </section>`;
  }

  function merchantSummary(readonly = false) {
    const invalid = merchantGroups.some(group => group.items.some(entry => entry.qty < entry.min));
    const total = merchantTotal(merchantGroups);
    return `<section class="cart-summary cart-summary--merchant" aria-labelledby="merchant-summary-title">
      <div class="cart-summary__head"><h2 id="merchant-summary-title">ملخّص التوريد</h2><span>${merchantGroups.length} مورّدين</span></div>
      <div class="cart-summary__rows">
        <div><span>عدد الوحدات</span><strong dir="ltr">${merchantGroups.reduce((sum, group) => sum + itemCount(group.items), 0)}</strong></div>
        <div><span>الإجمالي التقريبي</span><strong dir="ltr">${format(total)} د.أ</strong></div>
        <div class="is-total"><span>التوصيل والتأكيد</span><b>عبر مسار Spary</b></div>
      </div>
      <p class="cart-payment-note">${icon('shield', 17)}السعر المعروض تقريبي بحسب الشريحة الحالية؛ يراجع المورد التوفر والتفاصيل قبل التوريد.</p>
      ${state === 'offline' ? `<div class="cart-state-note cart-state-note--offline">${icon('info', 16)}آخر نسخة محفوظة. لا يمكن إرسال طلب توريد دون اتصال.</div>` : ''}
      <button class="cart-primary-action" type="button" data-action="primary" ${readonly || invalid ? 'disabled' : ''}>${invalid ? icon('alert', 17) : icon('check', 17)}${invalid ? 'عدّل الكميات أولًا' : 'تأكيد طلب التوريد'}</button>
    </section>`;
  }

  function statePanel(kind, roleName) {
    const permissionCopy = account === 'dual'
      ? 'بيانات الموردين وأسعارهم لا تظهر قبل اعتماد صفة التاجر. كمّل كتسوّق للزبون أو ارجع لحسابك.'
      : 'بيانات الموردين وأسعارهم لا تظهر قبل اعتماد صفة التاجر. ارجع إلى مساحة متجرك أو اطلب اعتماد الصفة.';
    const copy = {
      loading: ['جارٍ استعادة السلة', 'نجيب آخر نسخة محفوظة ونرتّبها حسب المتجر.'],
      error: ['ما قدرنا نحمّل السلة', 'صار عطل مؤقت. جرّب مرة ثانية، وإذا عندك نسخة محفوظة بنعرضها بدون ما نضيّع سياقك.'],
      permission: ['السلة متاحة للتاجر المقبول فقط', permissionCopy],
    }[state];
    const recovery = state === 'permission'
      ? account === 'dual'
        ? `<button class="cart-primary-action" type="button" data-action="switch-role" data-role="customer">${icon('cart', 17)}كمّل كتسوّق للزبون</button>`
        : `<button class="cart-primary-action" type="button" data-action="back">${icon('back', 17)}ارجع إلى متجري</button>`
      : `<button class="cart-primary-action" type="button" data-action="retry">${icon('ret', 17)}إعادة المحاولة</button>`;
    return `<section class="cart-state cart-state--${state}" role="${state === 'error' ? 'alert' : 'status'}"><span class="cart-state__icon">${icon(state === 'loading' ? 'clock' : state === 'permission' ? 'shield' : 'alert', 30)}</span><h2>${copy[0]}</h2><p>${copy[1]}</p>${recovery}<small class="cart-state__role">الدور الحالي: ${roleName}</small></section>`;
  }

  function customerSurface() {
    if (state === 'loading' || state === 'error') return statePanel(state, 'زبون');
    if (state === 'empty' || !customerItems.length) return customerEmpty();
    const readonly = state === 'offline';
    const stateBanner = state === 'guest'
      ? `<div class="cart-access-banner">${icon('user', 19)}<div><b>سلتك محفوظة كضيف</b><small>سجّل دخولك حتى تحفظ العنوان وتكمل الطلب.</small></div><button type="button" data-action="login">دخول</button></div>`
      : state === 'offline'
        ? `<div class="cart-inline-alert cart-inline-alert--offline">${icon('info', 17)}آخر نسخة موثوقة معروضة؛ التعديل والمتابعة مقفلان مؤقتًا.</div>`
        : '';
    return `<main class="cart-main cart-main--customer">${stateBanner}<section class="cart-section-intro"><div><h2>قطعك مرتّبة حسب التاجر</h2><p>طلب واحد، وكل جزء واضح لمين رايح.</p></div></section><div class="cart-parties">${customerGroups().map(([storeId, entries]) => customerGroup(storeId, entries, readonly)).join('')}</div>${customerSummary(readonly)}</main>`;
  }

  function merchantSurface() {
    if (state === 'loading' || state === 'error' || state === 'permission') return statePanel(state, 'تاجر');
    if (state === 'empty' || !merchantGroups.length) return `<section class="cart-state cart-state--empty"><span class="cart-state__icon">${icon('box', 30)}</span><h2>سلة التوريد فاضية</h2><p>افتح سوق الموردين من مساحة التاجر وأضف الأصناف التي تحتاجها لمتجرك.</p><button class="cart-primary-action" type="button" data-action="supplier-market">افتح سوق الموردين${icon('chev', 17)}</button></section>`;
    const readonly = state === 'offline';
    const stateBanner = state === 'validation'
      ? `<div class="cart-inline-alert cart-inline-alert--error" role="alert">${icon('alert', 17)}في أصناف أقل من الحد الأدنى. عدّل الكمية من البطاقة قبل متابعة طلب التوريد.</div>`
      : state === 'offline'
        ? `<div class="cart-inline-alert cart-inline-alert--offline">${icon('info', 17)}آخر نسخة محفوظة للقراءة فقط. لا نرسل طلبات جديدة دون اتصال.</div>`
        : '';
    const units = merchantGroups.reduce((sum, group) => sum + itemCount(group.items), 0);
    const invalid = merchantGroups.some(group => group.items.some(entry => entry.qty < entry.min));
    const total = merchantTotal(merchantGroups);
    return `<main class="cart-main cart-main--merchant">${stateBanner}<div class="cart-merchant-quickbar" aria-label="ملخص سريع للتوريد"><div><span>${invalid ? 'يحتاج تعديلًا' : 'جاهز للتأكيد'}</span><strong><b dir="ltr">${units}</b> وحدات <i aria-hidden="true"></i> <b dir="ltr">${format(total)}</b> د.أ</strong></div><button class="cart-merchant-quickbar__action" type="button" data-action="primary" ${readonly || invalid ? 'disabled' : ''}>${invalid ? icon('alert', 15) : icon('check', 15)}${invalid ? 'عدّل الكميات' : 'تأكيد التوريد'}</button></div><section class="cart-section-intro"><div><h2>أصنافك حسب المورّد</h2><p>راجع كل حد أدنى وشريحة سعر قبل التأكيد.</p></div><span>${merchantGroups.length} مورّدين</span></section><div class="cart-parties">${merchantGroups.map(group => merchantGroup(group, readonly)).join('')}</div>${merchantSummary(readonly)}</main>`;
  }

  function toast(message) {
    let live = $('.cart-toast', app);
    if (!live) return;
    live.textContent = message;
    live.hidden = false;
    clearTimeout(toast.timer);
    toast.timer = setTimeout(() => { live.hidden = true; }, 2800);
  }

  function render() {
    const scrollTop = app.scrollTop;
    const focused = document.activeElement?.closest('[data-action]');
    const focusKey = focused && app.contains(focused) ? { ...focused.dataset } : null;
    window.SparyShopping?.save('basket', customerItems);
    if (account !== 'customer') window.SparyShopping?.save('supply', merchantGroups);
    if (options.syncUrl !== false) {
      const current = new URL(location.href);
      current.searchParams.set('basket',JSON.stringify(customerItems));
      if (account !== 'customer') current.searchParams.set('supply',JSON.stringify(merchantGroups));
      history.replaceState({},'',current);
    }
    app.dataset.role = role;
    app.classList.toggle('cart-app--workflow', workflowSurface);
    app.classList.toggle('cart-app--merchant', workflowSurface && role === 'merchant');
    app.classList.toggle('cart-app--customer', workflowSurface && role === 'customer');
    app.innerHTML = `${topbar()}${role === 'customer' ? customerSurface() : merchantSurface()}<div class="cart-toast" aria-live="polite" hidden></div>`;
    wire();
    app.scrollTop = scrollTop;
    if (focusKey) [...app.querySelectorAll('[data-action]')].find(node => Object.entries(focusKey).every(([key,value]) => node.dataset[key] === value))?.focus({ preventScroll: true });
  }

  function confirmMerchantSupply() {
    const snapshot = merchantGroups.map(group => ({...group,items:group.items.map(entry => ({...entry,product:{...product(entry.id),title:productTitle(product(entry.id))}}))}));
    window.SparyShopping.save('supplyOrder', snapshot);
    window.SparyShopping.save('supply', []);
    window.SparyShopping.go('pages/MER-12-supplier-orders/index.html', {account,role:'merchant',created:'1'});
  }

  function navigate(action) {
    const flow = window.SparyShopping;
    if (!flow) return;
    const extra = { account, role, mode: role === 'merchant' ? 'merchant' : 'customer' };
    if (action === 'primary') {
      if (state === 'offline' || state === 'permission') return;
      if (role === 'merchant') {
        if (!merchantGroups.length || merchantGroups.some(group => group.items.some(entry => entry.qty < entry.min))) return;
        confirmMerchantSupply(); return;
      }
      if (!customerItems.length) return;
      flow.go('pages/CUS-06-checkout/index.html', { ...extra, state: state === 'guest' ? 'guest' : 'default' }); return;
    }
    const routes = { browse: 'pages/CUS-14-products/index.html', 'browse-offers':'pages/CUS-04-offers/index.html', 'continue-store':'pages/CUS-14-products/index.html', 'supplier-market':'pages/MER-11-supplier-market/index.html', login:'pages/SH-02-auth/index.html', notifications:'pages/SH-07-notifications/index.html' };
    if (routes[action]) flow.go(routes[action], {...extra, from: action === 'login' ? 'checkout' : 'cart'});
  }

  function wire() {
    $$('[data-action="switch-role"]', app).forEach(button => button.addEventListener('click', () => {
      const nextRole = button.dataset.role;
      role = nextRole;
      state = ['offline','loading','error'].includes(state) ? state : nextRole === 'merchant' && requestedState === 'permission' ? 'permission' : 'default';
      updateUrl(role);
      render();
    }));
    $$('[data-action="qty"]', app).forEach(button => button.addEventListener('click', () => {
      const entry = customerItems.find(item => item.id === Number(button.dataset.id));
      if (!entry) return;
      entry.qty = Math.max(1, entry.qty + Number(button.dataset.delta));
      render();
      toast('تحدّثت كمية القطعة');
    }));
    $$('[data-action="remove"]', app).forEach(button => button.addEventListener('click', () => {
      const index = customerItems.findIndex(item => item.id === Number(button.dataset.id));
      if (index < 0) return;
      const removedId = customerItems[index].id;
      customerItems.splice(index, 1);
      dispatch('remove', { id: removedId });
      render();
      toast('أُزيلت القطعة من السلة');
    }));
    $$('[data-action="merchant-qty"]', app).forEach(button => button.addEventListener('click', () => {
      const group = merchantGroups.find(item => item.id === button.dataset.group);
      const entry = group?.items.find(item => item.id === Number(button.dataset.id));
      if (!entry) return;
      entry.qty = Math.max(1, entry.qty + Number(button.dataset.delta));
      render();
      toast('تحدّثت كمية التوريد وسعر الشريحة');
    }));
    $$('[data-action="merchant-qty-input"]', app).forEach(input => {
      const commit = () => {
        const group = merchantGroups.find(item => item.id === input.dataset.group);
        const entry = group?.items.find(item => item.id === Number(input.dataset.id));
        if (!entry) return;
        const nextQty = Number(input.value);
        if (!Number.isFinite(nextQty) || !Number.isInteger(nextQty) || nextQty < 1) {
          input.value = entry.qty;
          return;
        }
        entry.qty = nextQty;
        render();
        toast('تحدّثت كمية التوريد وسعر الشريحة');
      };
      input.addEventListener('change', commit);
      input.addEventListener('keydown', event => {
        if (event.key === 'Enter') {
          event.preventDefault();
          input.blur();
        }
      });
    });
    $$('[data-action="merchant-remove"]', app).forEach(button => button.addEventListener('click', () => {
      const group = merchantGroups.find(item => item.id === button.dataset.group);
      if (!group) return;
      group.items = group.items.filter(item => item.id !== Number(button.dataset.id));
      merchantGroups = merchantGroups.filter(item => item.items.length);
      render();
      toast('أُزيل الصنف من عربة التوريد');
    }));
    $$('[data-action="retry"]', app).forEach(button => button.addEventListener('click', () => {
      state = 'default';
      render();
      toast('تم تحديث السلة');
    }));
    $$('[data-action="primary"]', app).forEach(button => button.addEventListener('click', () => {
      navigate('primary');
    }));
    $$('[data-action="notifications"]', app).forEach(button => button.addEventListener('click', () => {
      if (dispatch('notifications')) return;
      toast('تظهر إشعاراتك هنا');
    }));
    $$('[data-action="login"], [data-action="browse"], [data-action="browse-offers"], [data-action="supplier-market"], [data-action="continue-store"]', app).forEach(button => button.addEventListener('click', () => {
      if (dispatch(button.dataset.action, { store: button.dataset.store })) return;
      navigate(button.dataset.action);
    }));
    $$('[data-action="back"]', app).forEach(button => button.addEventListener('click', () => {
      if (dispatch('back')) return;
      if (history.length > 1) history.back();
    }));
  }

  render();
  return { render, getState: () => ({ account, role, state }) };
  }

  window.mountCartPage = mountCartPage;
  const standaloneApp = document.querySelector('#cart-app');
  if (standaloneApp) mountCartPage({ app: standaloneApp });
})();
