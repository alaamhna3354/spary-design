(() => {
  'use strict';

  const params = new URLSearchParams(location.search);
  let state = ['default', 'address', 'guest', 'loading', 'error', 'offline', 'empty', 'success'].includes(params.get('state'))
    ? params.get('state')
    : 'default';

  const app = document.querySelector('#checkout-app');
  const cartItems = ((state === 'success' ? window.SparyShopping?.read('order')?.items : window.SparyShopping?.basket(null)) || [
    { id: 1, qty: 1 },
    { id: 2, qty: 1 },
    { id: 13, qty: 1 },
  ]).filter(entry => L.some(item => item.id === entry.id));
  if (!cartItems.length) state = 'empty';
  const selectedAddress = window.SparyShopping?.read('address') || {label:'البيت',governorate:'عمّان',area:'الجبيهة',details:'شارع الجامعة، بناية 14، الطابق 3'};

  const safe = value => String(value).replace(/[&<>"']/g, char => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[char]));
  const format = value => Number(value).toFixed(3);
  const product = id => L.find(item => item.id === id);
  const productTitle = item => nm(item.n).name;
  const productPrice = item => lp(item);
  const productImage = item => item.pic
    ? `../../assets/${item.pic}`
    : img(nm(item.n).img, item.bg, item.id);
  const icon = (name, size = 20) => ic(name, size);
  const totalUnits = cartItems.reduce((sum, entry) => sum + entry.qty, 0);
  const cartTotal = cartItems.reduce((sum, entry) => {
    const item = product(entry.id);
    return sum + (item ? productPrice(item) * entry.qty : 0);
  }, 0);
  const deliveryShare = 2.750;
  const cartGroups = (() => {
    const grouped = new Map();
    cartItems.forEach(entry => {
      const item = product(entry.id);
      if (!item) return;
      if (!grouped.has(item.tr)) grouped.set(item.tr, []);
      grouped.get(item.tr).push(entry);
    });
    return [...grouped.entries()];
  })();

  const updateUrl = nextState => {
    const next = new URL(location.href);
    next.searchParams.set('state', nextState);
    history.replaceState({}, '', next);
  };

  const setState = nextState => {
    state = nextState;
    updateUrl(nextState);
    render();
    app.scrollTop = 0;
  };

  const go = path => window.SparyShopping.go('pages/' + path.replace(/^\.\.\//, ''));

  function progress(current = 'address') {
    const confirm = current === 'confirm';
    return `<ol class="checkout-progress" aria-label="تقدم الطلب">
      <li class="is-complete"><span>${icon('check', 13)}</span><small>السلة</small></li>
      <li class="${confirm ? 'is-complete' : 'is-active'}" ${confirm ? '' : 'aria-current="step"'}><span>${confirm ? icon('check', 13) : '2'}</span><small>العنوان</small></li>
      <li class="${confirm ? 'is-active' : ''}" ${confirm ? 'aria-current="step"' : ''}><span>3</span><small>التأكيد</small></li>
    </ol>`;
  }

  function topbar() {
    const confirm = state === 'success';
    return `<header class="checkout-topbar">
      <div class="checkout-topbar__row">
        <div class="checkout-topbar__brand" aria-label="Spary">${LOCKUP}</div>
        <div class="checkout-topbar__actions">
          <button class="checkout-topbar__action" type="button" data-action="back" aria-label="رجوع">${icon('back', 20)}</button>
          <button class="checkout-topbar__action checkout-topbar__notification" type="button" data-action="notifications" aria-label="الإشعارات، 3 جديدة">${icon('bell', 19)}<span>3</span></button>
        </div>
      </div>
      <div class="checkout-topbar__copy">
        <h1>${confirm ? 'تم حفظ طلبك.' : 'كمّل طلبك.'}</h1>
        <p>${confirm ? 'ملخص واضح لما تم حفظه وما سيحدث بعده.' : 'عنوان واضح، مراجعة سريعة، ودفع عند الاستلام.'}</p>
        <span class="checkout-topbar__context">طلب واحد · ${totalUnits} قطع · ${cartGroups.length} متاجر</span>
      </div>
      ${progress(confirm ? 'confirm' : 'address')}
    </header>`;
  }

  function addressSection(selected = state !== 'address') {
    return `<section class="checkout-section checkout-address-section" aria-labelledby="checkout-address-title">
      <div class="checkout-section__head">
        <div><h2 id="checkout-address-title">عنوان التوصيل</h2><p>وين تحب يوصل طلبك؟</p></div>
        <button class="checkout-text-button" type="button" data-action="address">${selected ? 'تغيير' : 'اختيار'}</button>
      </div>
      ${selected
        ? `<button class="checkout-address-card" type="button" data-action="address" aria-label="العنوان المحدد: ${safe(selectedAddress.label)}، ${safe(selectedAddress.area)}">
            <span class="checkout-address-card__icon">${icon('pin', 19)}</span>
            <span class="checkout-address-card__copy"><b>${safe(selectedAddress.label)}</b><small>${safe(selectedAddress.governorate)} · ${safe(selectedAddress.area)}</small><em>${safe(selectedAddress.details)}</em></span>
            <span class="checkout-address-card__check">${icon('check', 15)}</span>
          </button>`
        : `<div class="checkout-address-empty"><span>${icon('pin', 20)}</span><div><b>ما اخترت عنوانًا بعد</b><small>اختَر عنوانًا حتى نحسب تفاصيل التوصيل قبل التأكيد.</small></div><button type="button" data-action="address">اختيار عنوان</button></div>`}
      <p class="checkout-privacy-note">${icon('shield', 14)}العنوان التفصيلي يصل لشركة التوصيل فقط، ولا يظهر للتاجر.</p>
    </section>`;
  }

  function deliverySection() {
    return `<section class="checkout-delivery-note" aria-label="معلومة التوصيل">
      <span class="checkout-delivery-note__icon">${icon('truck', 18)}</span>
      <div><b>التوصيل لبابك</b><small>أجرة التوصيل تظهر كبند مستقل حسب المنطقة وعدد نقاط الاستلام.</small></div>
      <strong>حسب المنطقة</strong>
    </section>`;
  }

  function merchantDelivery(storeId, sum) {
    const store = TR[storeId];
    if (!store?.free) return `<span class="checkout-merchant__delivery">${icon('truck', 14)}أجرة هذا الجزء تُحسب حسب المنطقة</span>`;
    const remaining = Math.max(0, store.free - sum);
    return remaining
      ? `<span class="checkout-merchant__delivery">${icon('truck', 14)}باقي ${format(remaining)} د.أ للتوصيل المجاني</span>`
      : `<span class="checkout-merchant__delivery is-free">${icon('check', 14)}التوصيل مجاني من هذا المتجر</span>`;
  }

  function reviewSection() {
    return `<section class="checkout-section checkout-review-section" aria-labelledby="checkout-review-title">
      <div class="checkout-section__head">
        <div><h2 id="checkout-review-title">مراجعة القطع</h2><p>${totalUnits} قطع من ${cartGroups.length} متاجر</p></div>
        <button class="checkout-text-button" type="button" data-action="cart">تعديل السلة</button>
      </div>
      <div class="checkout-merchant-list">
        ${cartGroups.map(([storeId, entries]) => {
          const store = TR[storeId];
          const sum = entries.reduce((total, entry) => {
            const item = product(entry.id);
            return total + (item ? productPrice(item) * entry.qty : 0);
          }, 0);
          return `<section class="checkout-merchant-group" aria-labelledby="checkout-store-${storeId}">
            <header><span class="checkout-merchant-group__icon">${icon('store', 16)}</span><div><h3 id="checkout-store-${storeId}">${safe(store.name)}</h3><small>${safe(store.area)}</small></div><b>${entries.length} قطع</b></header>
            <div class="checkout-items">
              ${entries.map(entry => {
                const item = product(entry.id);
                return `<div class="checkout-item">
                  <img src="${productImage(item)}" alt="${safe(productTitle(item))}">
                  <div class="checkout-item__copy"><b>${safe(productTitle(item))}</b><small>${safe(item.cars)}</small><span>الكمية: <strong dir="ltr">${entry.qty}</strong></span></div>
                  <strong class="checkout-item__price" dir="ltr"><small>السعر النهائي</small>${format(productPrice(item) * entry.qty)} <small>د.أ</small></strong>
                </div>`;
              }).join('')}
            </div>
            <footer><span>مجموع هذا المتجر</span><strong dir="ltr">${format(sum)} د.أ</strong></footer>
            ${merchantDelivery(storeId, sum)}
          </section>`;
        }).join('')}
      </div>
    </section>`;
  }

  function paymentSection() {
    return `<section class="checkout-section checkout-payment-section" aria-labelledby="checkout-payment-title">
      <div class="checkout-section__head"><div><h2 id="checkout-payment-title">طريقة الدفع</h2><p>الدفع عند الاستلام فقط في هذه المرحلة.</p></div></div>
      <div class="checkout-payment-option" aria-label="الدفع عند الاستلام، محدد">
        <span class="checkout-payment-option__icon">${icon('cash', 19)}</span>
        <span><b>الدفع عند الاستلام</b><small>لا تدفع داخل التطبيق. تُحصّل شركة التوصيل المبلغ عند التسليم.</small></span>
        <span class="checkout-payment-option__check">${icon('check', 15)}</span>
      </div>
    </section>`;
  }

  function fitmentNotice() {
    return `<div class="journey-fitment-alert" role="note">${icon('alert', 16)}<div><b>بيانات الملاءمة غير كافية</b><span>راجع بيانات السيارة أو أكّد الملاءمة قبل تثبيت الطلب. لا نعتبر السعر تأكيدًا للتوافق.</span></div></div>`;
  }

  function summary(readonly = false, selected = state !== 'address') {
    const locked = readonly || !selected;
    const deliveryLabel = selected ? `${format(deliveryShare)} د.أ` : 'عند تحديد العنوان';
    const codLabel = selected ? `${format(cartTotal + deliveryShare)} د.أ` : 'بانتظار العنوان';
    const freeStoreNames = cartGroups.filter(([storeId, entries]) => {
      const store = TR[storeId];
      const storeTotal = entries.reduce((sum, entry) => {
        const item = product(entry.id);
        return sum + (item ? productPrice(item) * entry.qty : 0);
      }, 0);
      return store?.free && storeTotal >= store.free;
    }).map(([storeId]) => TR[storeId].name);
    const freeShippingMessage = freeStoreNames.length
      ? `التوصيل مجاني من ${freeStoreNames.join(' و')}.`
      : 'لم يتحقق الحد المجاني ضمن السلة الحالية؛ رسوم التوصيل الظاهرة أعلاه هي المبلغ المعتمد في المعاينة.';
    return `<section class="checkout-summary" aria-labelledby="checkout-summary-title">
      <div class="checkout-summary__head"><h2 id="checkout-summary-title">ملخص المبلغ</h2><span>بالدينار الأردني</span></div>
      <div class="journey-price-breakdown checkout-summary__rows">
        <div class="journey-price-row"><span>إجمالي أسعار القطع</span><strong dir="ltr">${format(cartTotal)} د.أ</strong></div>
        <div class="journey-price-row"><span>رسوم التوصيل</span><b dir="ltr">${deliveryLabel}</b></div>
        <div class="journey-price-row journey-price-row--total"><span>إجمالي الدفع عند الاستلام<small>الإجمالي الذي يرسله النظام للتسليم</small></span><strong dir="ltr">${codLabel}</strong></div>
      </div>
      ${selected ? `<p class="journey-free-shipping">${icon('truck', 16)}<span><b>حالة التوصيل المجاني</b>${freeShippingMessage}</span></p>` : ''}
      <p class="checkout-summary__note">${icon('info', 16)}لا يُرسل الطلب للتوصيل إلا بعد تأكيد جميع التجار. إذا تغيّر عرض، نرجع لك لاعتماد الإجمالي النهائي.</p>
      <button class="checkout-primary" type="button" data-action="confirm" ${locked ? 'disabled' : ''}>${icon(locked ? 'shield' : 'check', 17)}${locked ? (readonly ? 'المتابعة متوقفة دون اتصال' : 'اختَر عنوانًا للمتابعة') : 'أكّد الطلب'}</button>
      <button class="checkout-secondary" type="button" data-action="cart">تعديل السلة</button>
    </section>`;
  }

  function inlineState() {
    if (state === 'offline') return `<div class="checkout-inline-alert checkout-inline-alert--offline" role="status">${icon('info', 17)}آخر نسخة موثوقة معروضة. لا يمكن تأكيد الطلب دون اتصال.</div>`;
    return '';
  }

  function defaultSurface() {
    const selected = state !== 'address';
    return `${topbar()}<main class="checkout-main">
      ${inlineState()}
      <section class="checkout-intro"><div><h2>مراجعة أخيرة قبل الإرسال</h2><p>كل جزء من طلبك واضح قبل ما يوصل للتجار.</p></div><span>${totalUnits} قطع</span></section>
      ${addressSection(selected)}
      ${deliverySection()}
      ${fitmentNotice()}
      ${summary(state === 'offline', selected)}
    </main>`;
  }

  function statePanel(kind) {
    const content = {
      guest: ['سجّل دخولك حتى تكمل', 'سلتك جاهزة، لكن حفظ العنوان وتأكيد الطلب يحتاجان حسابًا مسجّلًا.', 'login', 'الدخول برقم الموبايل'],
      empty: ['السلة فاضية حاليًا', 'أضف قطعة واحدة على الأقل حتى نقدر نجهّز عنوان التوصيل والإجمالي.', 'cart', 'العودة إلى السلة'],
      loading: ['نحضّر مراجعة طلبك', 'نرتّب العنوان والقطع ونراجع آخر نسخة محفوظة.', 'loading', ''],
      error: ['ما قدرنا نجهّز الطلب', 'صار عطل مؤقت. جرّب مرة ثانية، ولن نفقد سلتك.', 'retry', 'إعادة المحاولة'],
    }[kind];
    if (kind === 'loading') return `${topbar()}<main class="checkout-state checkout-state--loading" aria-busy="true"><span class="checkout-state__icon">${icon('clock', 29)}</span><h2>${content[0]}</h2><p>${content[1]}</p><div class="checkout-skeleton"><i></i><i></i><i></i></div></main>`;
    return `${topbar()}<main class="checkout-state checkout-state--${kind}" role="${kind === 'error' ? 'alert' : 'status'}"><span class="checkout-state__icon">${icon(kind === 'guest' ? 'user' : kind === 'empty' ? 'cart' : 'alert', 29)}</span><h2>${content[0]}</h2><p>${content[1]}</p><button class="checkout-primary" type="button" data-action="${content[2]}">${icon(kind === 'error' ? 'ret' : kind === 'guest' ? 'user' : 'cart', 17)}${content[3]}</button><button class="checkout-secondary" type="button" data-action="back">رجوع</button></main>`;
  }

  function successSurface() {
    return `${topbar()}<main class="checkout-confirmation" role="status">
      <section class="checkout-confirmation__hero" aria-labelledby="confirmation-title">
        <span class="checkout-confirmation__mark">${icon('check', 28)}</span>
        <div>
          <h2 id="confirmation-title">تم حفظ طلبك للمتابعة</h2>
          <p>المعاينة لا ترسل طلبًا خارجيًا بعد. ستتابع حالة تأكيد التجار والتوصيل من داخل Spary.</p>
        </div>
      </section>

      <section class="checkout-confirmation__money" aria-labelledby="confirmation-money-title">
        <header class="checkout-confirmation__section-head">
          <div><h3 id="confirmation-money-title">المبلغ المعتمد في المعاينة</h3><p>بالدينار الأردني · الدفع عند الاستلام</p></div>
          <span class="checkout-confirmation__section-icon">${icon('cash', 17)}</span>
        </header>
        <div class="checkout-confirmation__total">
          <span>إجمالي الدفع عند الاستلام</span>
          <strong dir="ltr">${format(cartTotal + deliveryShare)} <small>د.أ</small></strong>
          <em>الإجمالي الذي يرسله النظام للتسليم</em>
        </div>
        <div class="checkout-confirmation__breakdown">
          <div><span>إجمالي أسعار القطع</span><strong dir="ltr">${format(cartTotal)} د.أ</strong></div>
          <div><span>رسوم التوصيل</span><strong dir="ltr">${format(deliveryShare)} د.أ</strong></div>
        </div>
        <p class="journey-price-note">${icon('info', 16)}تُحصّل شركة التوصيل المبلغ عند التسليم، وليس داخل تطبيق Spary.</p>
      </section>

      <section class="checkout-confirmation__status" aria-labelledby="confirmation-status-title">
        <header class="checkout-confirmation__section-head">
          <div><h3 id="confirmation-status-title">ماذا يحدث بعد ذلك؟</h3><p>حالة تسليم الطلب منفصلة عن حالة التحصيل المالي.</p></div>
          <span class="checkout-confirmation__section-icon">${icon('truck', 17)}</span>
        </header>
        <div class="checkout-confirmation__status-list">
          <div class="checkout-confirmation__status-item">
            <span class="checkout-confirmation__status-icon">${icon('store', 17)}</span>
            <div><small>تسليم الطلب</small><b>بانتظار تأكيد التجار</b><p>بعد اعتماد كل قطعة، ننسّق الشحن عبر شركات التوصيل الموجودة داخل Spary.</p></div>
          </div>
          <div class="checkout-confirmation__status-item">
            <span class="checkout-confirmation__status-icon checkout-confirmation__status-icon--cash">${icon('cash', 17)}</span>
            <div><small>تأكيد التحصيل</small><b>يتم عند التسليم</b><p>تُحدّث حالة التحصيل بعد استلام شركة التوصيل للمبلغ.</p></div>
          </div>
        </div>
      </section>

      <div class="checkout-confirmation__actions">
        <button class="checkout-primary" type="button" data-action="orders">شوف حالة الطلب</button>
        <button class="checkout-secondary" type="button" data-action="cart">العودة للسلة</button>
      </div>
    </main>`;
  }

  function render() {
    if (!app) return;
    if (state === 'success') app.innerHTML = successSurface();
    else if (['guest', 'empty', 'loading', 'error'].includes(state)) app.innerHTML = statePanel(state);
    else app.innerHTML = defaultSurface();
  }

  app?.addEventListener('click', event => {
    const target = event.target.closest('[data-action]');
    if (!target) return;
    const action = target.dataset.action;
    if (action === 'back') {
      if (history.length > 1) history.back();
      else go('../CUS-05-cart/index.html?state=default');
    }
    if (action === 'address') go('../SH-06-addresses/index.html?state=checkout&from=CUS-06');
    if (action === 'cart') go('../CUS-05-cart/index.html?state=default');
    if (action === 'login') go('../SH-02-auth/index.html?from=checkout');
    if (action === 'orders') go('../CUS-07-orders/index.html?state=default');
    if (action === 'retry') setState('default');
    if (action === 'confirm' && state === 'default' && cartItems.length) {
      window.SparyShopping.save('order', {items:cartItems});
      window.SparyShopping.save('basket', []);
      setState('success');
    }
  });

  render();
})();
