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

  if(role==='customer' && state==='default' && params.get('persona')==='guest')state='guest';
  const defaultCustomerItems = window.retailOrders?.sample() || [
    { id: 1, qty: 1 },
    { id: 2, qty: 1 },
    { id: 13, qty: 1 },
  ];
  const flow=window.SparyShopping;
  // This delivery amount belongs only to the local estimate before address selection.
  const exampleShare=2.750;
  const savedBasket=()=>flow?.read('basket') ?? (Array.isArray(options.customerItemIds)
    ? options.customerItemIds.map(id=>({id:Number(id),qty:1}))
    : defaultCustomerItems);
  const customerItems=savedBasket();
  let observedBasket=JSON.stringify(flow?.read('basket')),basketFault=false;
  const readRemoved=()=>{
    const saved=flow?.read('removed');
    return Array.isArray(saved)?saved.filter(r=>Number.isSafeInteger(r?.id) && Number.isSafeInteger(r.qty) && r.qty>0 &&
      Number.isFinite(r.unit) && !customerItems.some(item=>item.id===r.id)):[];
  };
  let removed=readRemoved();
  const saveRemoved=()=>flow?.save('removed',removed);
  const bill=()=>retailDelivery.bill(customerItems,exampleShare);
  const orders=window.supplyOrders;
  const example=params.getAll('scenario').length===1 ? params.get('scenario') : '';
  const merchantAccess=()=>!['permission','unauthorized','guest','denied','locked','pending'].includes(requestedState)
    && !!flow?.supplyEligible();
  const offline=()=>state==='offline' || !navigator.onLine;
  let merchantGroups=[], pending=null, cartError='', submitting=false, activeReview=null;
  const typed=new Map();
  const lineKey=(group,id)=>group+':'+id;

  function loadSupply() {
    merchantGroups=[];
    cartError='';
    pending=null;
    if (role!=='merchant') return;
    if (!merchantAccess()) {state='permission';return;}
    if(state==='permission')state='default';
    if (['loading','empty','permission','error'].includes(state)) return;
    try {
      pending=orders.pending();
      let groups=flow.read('supply');
      if (!groups && !pending && !params.has('supply') && !params.has('supplyOrder')) {
        groups=orders.sample();
        if (example==='validation' || state==='validation') {
          const line=groups[0]?.items[0];
          if (line) line.qty=Math.max(1,line.min-1);
        }
        if (!offline() && !flow.save('supply',groups)) throw Error('تعذّر حفظ مثال السلة في هذا التبويب.');
      }
      merchantGroups=groups || [];
    } catch(error) { cartError=error.message; }
  }
  function saveSupply(groups) {
    if (!merchantAccess() || offline() || pending) return false;
    try {
      if (JSON.stringify(flow.supplyState().cart || [])!==JSON.stringify(merchantGroups)) {
        loadSupply();
        render();
        toast('تغيّرت السلة. عرضنا آخر نسخة لمراجعتها.');
        return false;
      }
      if (!flow.save('supply',groups)) throw Error('تعذّر حفظ التغيير. بقيت الكميات السابقة.');
      merchantGroups=groups;
      return true;
    } catch(error) {
      render();
      toast(error.message);
      return false;
    }
  }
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
  const product = id => role==='customer' && window.retailCatalog ? retailCatalog.find(id) : merchantGroups.flatMap(group => group.items).find(entry => entry.id === id)?.product || L.find(item => item.id === id);
  const productImage = item => item.pic
    ? `${assetBase}${item.pic}`
    : role==='customer' && item.n==='pads_f' ? assetBase+'offer-placeholder.webp' : img(nm(item.n).img, item.bg, item.id);
  const productTitle = item => item.title || nm(item.n).name;
  const productPrice = item => lp(item);
  const mark = (size = 28) => `<svg class="cart-mark__svg" width="${size}" height="${size}" viewBox="8 8 84 84" fill="currentColor" aria-hidden="true"><path d="${MARK_PATH}"/><path d="${MARK_PATH}" transform="rotate(180 50 50)"/></svg>`;
  const icon = (name, size = 20) => name === 'minus'
    ? `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M5 12h14"/></svg>`
    : ic(name, size);
  const itemCount = items => items.reduce((sum, item) => sum + item.qty, 0);
  const updateUrl = nextRole => {
    if (options.syncUrl === false) {
      dispatch('switch-role', { role: nextRole });
      return;
    }
    const next = new URL(location.href);
    next.searchParams.set('role', nextRole);
    next.searchParams.set('mode',nextRole);
    next.searchParams.set('account', account);
    next.searchParams.set('state', 'default');
    history.replaceState({}, '', next);
  };

  function topbar() {
    const count = role === 'merchant' ? merchantGroups.reduce((sum, group) => sum + itemCount(group.items), 0) : itemCount(customerItems);
    const customer = role === 'customer';
    const groups = customer ? bill().groups.length : merchantGroups.filter(g=>g.items.some(i=>!i.restricted)).length;
    const accountLabel = account === 'dual' ? (customer ? 'حساب بدورين · أتسوّق لنفسي' : 'حساب بدورين · متجري') : account === 'merchant' ? 'متجري · تاجر مقبول' : 'مساحة الزبون';
    const roleCopy = workflowSurface
      ? customer ? 'كل متجر بحصّة واضحة، والتوصيل ينحسب قبل التأكيد.' : merchantAccess()?'راجع الكمية والهدية لكل مورّد قبل التأكيد.':flow?.canReadSupplyOrders()?'اختصاصات متجرك تحدّد القطع المتاحة للشراء.':'تحتاج إلى حساب تاجر مقبول لعرض السلة.'
      : customer ? 'راجِع القطع والتاجر والتوصيل قبل ما تكمل.' : 'كمية واضحة، سعر شريحة واضح، وقرار جاهز للمورّد.';
    const heading = workflowSurface
      ? customer ? 'سلّتك.<br><em>جاهزة تكمل.</em>' : 'عربة التوريد.<br><em>لمتجرك.</em>'
      : customer ? 'سلّتك جاهزة.' : 'جهّز طلب التوريد.';
    return `<header class="cart-topbar cart-topbar--${role}">
      <div class="cart-topbar__row">
        <div class="cart-topbar__brand" aria-label="Spary">${LOCKUP}</div>
        <div class="cart-topbar__actions">
          <button class="cart-topbar__action" type="button" data-action="back" aria-label="رجوع">${icon('back', 20)}</button>
          ${state === 'guest' ? `<button class="cart-topbar__action" type="button" data-action="login" aria-label="تسجيل الدخول">${icon('user', 19)}</button>` : `${SparyBell.button(role,icon('bell', 19),'cart-topbar__action cart-topbar__notification')}`}
        </div>
      </div>
      <span class="cart-topbar__watermark" aria-hidden="true">${icon(customer ? 'cart' : 'box', 150)}</span>
      <div class="cart-topbar__copy">
        <h1>${heading}</h1>
        <p>${roleCopy}</p>
        ${workflowSurface ? '' : `<span class="cart-topbar__context">${accountLabel}</span>`}
      </div>
      ${customer || merchantAccess()?`<div class="cart-topbar__meta" aria-label="ملخّص السلة"><span>${SparyCount.text(count, customer ? 'part' : 'unit')}</span><i aria-hidden="true"></i><span>${SparyCount.text(groups, customer ? 'store' : 'supplier')}</span></div>`:''}
      ${roleContext()}
    </header>`;
  }

  let dualRevoked=false;
  function roleContext() {
    if(account==='dual' && (dualRevoked || state==='guest' || params.get('persona')==='guest'))return '';
    if (role==='merchant' && !merchantAccess())return '';
    if (workflowSurface && role === 'merchant' && account!=='dual') {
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
    const tags = typeof partTagInfo === 'function' ? partTagInfo(item) : [{ kind: item.cond === 'used' ? 'used' : 'new', label: item.cond === 'used' ? 'مستعملة' : 'جديدة', icon: item.cond === 'used' ? 'ret' : 'sparkle' }];
    return `<div class="cart-item__badges">${tags.map(tag => mediaTag(tag.kind, tag.label, tag.icon)).join('')}</div>`;
  }

  const retailAmount=amount=>`<span class="rc-money"><bdi dir="ltr">${format(amount)}</bdi> د.أ</span>`;
  const linePrice=(price,qty)=>Math.round(price*1000)*qty/1000;
  const uniqueName=item=>safe(productTitle(item)+' من '+TR[item.tr].name);
  function customerItem(entry,readonly=false) {
    const item=product(entry.id);
    if(!item)return '';
    const title=safe(productTitle(item));
    const used=item.cond==='used';
    const unit=productPrice(item);
    const lock=readonly?'disabled':'';
    return `<article class="cart-item ${readonly?'is-readonly':''}" data-item="${item.id}">
      <button type="button" data-action="cart-detail" data-id="${item.id}" data-store="${item.tr}" class="rc-detail" aria-label="تفاصيل ${uniqueName(item)}">
        <img class="cart-item__image" src="${productImage(item)}" alt="">
        <span>التفاصيل</span>
      </button>
      <div class="cart-item__body">
        ${itemBadges(item)}
        <h3>${title}</h3>
        <p>${safe(item.cars).replace(/\d{4}[–-]\d{4}/g,'<bdi dir="ltr">$&</bdi>')}</p>
        ${item.oem?`<bdi dir="ltr" class="cart-item__oem">${safe(item.oem)}</bdi>`:''}
        <div class="cart-item__unit"><span>سعر الوحدة</span><b>${retailAmount(unit)}</b>
          ${item.offer?`<del>${retailAmount(item.price)}</del>`:''}</div>
        <div class="cart-item__footer">
          ${used?'<span class="rc-used">قطعة مستعملة واحدة</span>':`<div class="cart-qty" role="group" aria-label="كمية ${uniqueName(item)}">
            <button type="button" data-action="qty" data-id="${item.id}" data-delta="1" ${lock} aria-label="زيادة كمية ${title}">${icon('plus',17)}</button>
            <b dir="ltr" aria-live="polite">${entry.qty}</b>
            <button type="button" data-action="qty" data-id="${item.id}" data-delta="-1" ${readonly || entry.qty<=1?'disabled':''} aria-label="إنقاص كمية ${title}">${icon('minus',17)}</button>
          </div>`}
          <strong class="cart-item__price"><small class="cart-item__price-label">المجموع</small><span dir="ltr">${format(linePrice(unit,entry.qty))} <em>د.أ</em></span></strong>
        </div>
      </div>
      <button type="button" class="cart-item__remove" data-action="remove" data-id="${item.id}" ${lock} aria-label="إزالة ${uniqueName(item)}">${icon('trash',18)}</button>
    </article>`;
  }
  function undoPanel(readonly) {
    if(!removed.length)return '';
    return `<section class="rc-removed" aria-label="المحذوفات">${removed.map(row=>{
      const item=product(row.id);
      const available=item && item.tr===row.store;
      const changed=available && row.unit!==productPrice(item);
      return `<div><div>${available?`<b>${safe(productTitle(item))} × ${row.qty}</b><small>أُزيلت من ${safe(TR[item.tr].name)}</small>${changed?`<small>تغيّر سعر الوحدة من ${retailAmount(row.unit)} إلى ${retailAmount(productPrice(item))}</small>`:''}`:'<b>قطعة محذوفة غير متاحة الآن</b>'}</div>
        ${available?`<button type="button" data-action="restore" data-id="${row.id}" data-unit="${productPrice(item)}" ${readonly?'disabled':''}>${changed?'استعادة بالسعر الحالي':'استعادة'}</button>`:''}</div>`;
    }).join('')}</section>`;
  }
  function unavailableItems(missing,readonly) {
    if(!missing?.length)return '';
    return `<section class="rc-removed" aria-label="قطع غير متاحة">${missing.map(row=>`<div><div><b>قطعة غير متاحة × ${row.qty}</b><small>أزلها لمتابعة الطلب. لم تُحتسب ضمن المجموع.</small></div><button type="button" data-action="remove" data-id="${row.id}" ${readonly?'disabled':''}>إزالة</button></div>`).join('')}</section>`;
  }
  function deliveryNote(group) {
    const {enabled,remaining,free,progress,threshold,subtotal,customer}=group;
    return `<div class="cart-delivery ${free?'cart-delivery--free':''}">
      <div class="cart-delivery__head"><span>${icon('truck',16)}<b>${free?'التوصيل على المتجر':`توصيل تقديري ${retailAmount(customer)}`}</b></span></div>
      <small>القطع ${retailAmount(subtotal)}${enabled && threshold>0?` · حد المجانية ${retailAmount(threshold)}`:''}</small>
      ${enabled && remaining>0?`<div class="cart-delivery__track" role="progressbar" aria-label="التقدّم نحو التوصيل المجاني" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${progress}"><i style="width:min(${progress}%,calc(100% - 12px))"></i></div>
        <small>أضف <strong class="cart-delivery__remaining">${retailAmount(remaining)}</strong> من هذا المتجر ليصبح التوصيل مجانيًا.</small>`:''}
    </div>`;
  }
  function customerGroup(group,readonly=false) {
    const store=TR[group.tr];
    return `<section class="cart-party cart-party--customer" data-store="${group.tr}" aria-labelledby="customer-store-${group.tr}">
      <header class="cart-party__header"><span class="cart-party__icon">${icon('store',21)}</span>
        <div><h2 id="customer-store-${group.tr}">${safe(store.name)}</h2><p>${safe(store.area)} · ${store.rating} ★</p></div></header>
      <div class="cart-party__items">${group.items.map(entry=>customerItem(entry,readonly)).join('')}</div>
      ${deliveryNote(group)}
      ${readonly?'':`<button class="cart-link-button" type="button" data-action="continue-store" data-store="${group.tr}">${icon('plus',16)}كمّل من نفس المتجر</button>`}
    </section>`;
  }
  function customerSummary(plan,readonly=false) {
    const guest=state==='guest';
    return `<section class="cart-summary" aria-labelledby="customer-summary-title">
      <div class="cart-summary__head"><h2 id="customer-summary-title">ملخّص السلة</h2><span>${SparyCount.text(plan.groups.length,'store')} · طلب واحد</span></div>
      <div class="journey-price-breakdown cart-summary__rows" aria-label="تفاصيل المبلغ">
        <div class="journey-price-row"><span>إجمالي أسعار القطع</span><strong dir="ltr">${format(plan.subtotal)} د.أ</strong></div>
        <div class="journey-price-row" data-delivery><span>التوصيل التقديري</span><strong dir="ltr">${format(plan.delivery)} د.أ</strong></div>
        <div class="journey-price-row journey-price-row--total"><span>المتوقّع عند الاستلام</span><strong dir="ltr">${format(plan.total)} د.أ</strong></div>
      </div>
      <p class="journey-price-note">${icon('info',16)}أجرة التوصيل تقديرية حتى تحديد العنوان. تُحتسب حصّتك فقط بعد جمع القطع من كل متجر على حدة.</p>
      <button class="cart-primary-action" type="button" data-action="primary" ${readonly || !plan.ok?'disabled':''}>${guest?icon('user',17)+'سجّل دخولك وأكمل الطلب':'أكمل الطلب'}</button>
    </section>`;
  }
  function customerEmpty() {
    return `<section class="cart-state cart-state--empty" role="status"><span class="cart-state__icon">${icon('cart', 30)}</span><h2>سلتك فاضية حاليًا</h2><p>اختار القطعة من البحث أو شوف العروض، وخليها جاهزة لطلب واحد.</p><button class="cart-primary-action" type="button" data-action="browse">${icon('search', 17)}دوّر على قطعتك</button><button class="cart-secondary-action" type="button" data-action="browse-offers">شوف العروض</button></section>`;
  }


  const qtyText=n=>`<bdi dir="ltr">${safe(n)}</bdi>`;
  const dinar=n=>`<span class="sc-money">${qtyText(format(n))} د.أ</span>`;
  const units=q=>`مدفوعة ${qtyText(q.paid)} · مجانًا ${qtyText(q.free)} · تستلم ${qtyText(q.received)}`;
  const fitText=text=>safe(text || '').replace(/\d{4}[-–]\d{4}/g,'<bdi dir="ltr">$&</bdi>');
  const nameOf=line=>safe(line.product?.title || 'صنف التوريد');
  const canEdit=()=>!offline() && !pending && !submitting;
  const hasInvalid=plan=>plan.lines.some(line=>typed.has(lineKey(plan.id,line.id)));
  const canReview=plan=>canEdit() && plan.ok && !hasInvalid(plan);

  function merchantTier(line) {
    const terms=line.terms;
    if (!terms || !line.after.ok) return '';
    const prices=line.tiers;
    const gifts=terms.bonusActive ? terms.bonus : [];
    if (prices.length<2 && !gifts.length) return '';
    const applied=prices.findLastIndex(([min])=>min<=line.qty);
    const bonus=gifts.findLastIndex(row=>row.min<=line.qty);
    const label=[prices.length>1?'أسعار الكمية ('+prices.length+')':'',gifts.length?'البونص ('+gifts.length+')':''].filter(Boolean).join(' · ');
    return `<details class="sc-tiers"><summary>${label}</summary>
      ${prices.length>1?`<div class="sc-tier-list">${prices.map(([min],idx)=>`<div ${idx===applied?'aria-current="true"':''}>
        <span>من ${qtyText(min)}</span><b>${dinar(listingPricing.quote(terms,min).unit)} للقطعة</b>
      </div>`).join('')}</div>`:''}
      ${gifts.length?`<p>تُحسب أعلى هدية مستحقّة مرة واحدة على الكمية المدفوعة.</p><div class="sc-tier-list">${gifts.map(({min,qty},idx)=>`<div ${idx===bonus?'aria-current="true"':''}>
        <span>اشترِ ${qtyText(min)}</span><b>${qtyText(qty)} مجانًا</b>
      </div>`).join('')}</div>`:''}
    </details>`;
  }
  const difference=line=>line.changed && line.after.ok ? `<div class="sc-change">
    <b>${safe(line.reason || 'تغيّرت شروط الصنف')}</b>
    <div>عند الإضافة · ${line.before?.ok?`${dinar(line.before.total)} · ${qtyText(line.before.free)} مجانًا`:'لم تبلغ الكمية الحد السابق'}</div>
    <div>الآن · ${dinar(line.after.total)} · ${qtyText(line.after.free)} مجانًا</div>
  </div>` : '';
  function lineTotals(line,invalid) {
    const q=line.after;
    if (invalid || !q.ok) return `<div class="sc-change" role="alert">${invalid?'أدخل عددًا صحيحًا من 1 إلى 9999.':safe(line.reason || 'راجع كمية الصنف.')}</div>`;
    const next=q.next;
    return `${difference(line)}
      <div class="sc-row"><span>سعر القطعة</span><b>${dinar(q.unit)}</b></div>
      <div class="sc-row sc-total"><span>إجمالي الصنف</span><b>${dinar(q.total)}</b></div>
      <div class="sc-units${q.free?' sc-gift':''}">${units(q)}</div>
      ${next?`<p class="sc-next">عند ${qtyText(next.min)} قطعة · ${dinar(next.unit)} للقطعة${next.free?' + '+qtyText(next.free)+' مجانًا':''}</p>`:''}
      ${merchantTier(line)}`;
  }

  function merchantItem(group,line) {
    const item=line.product || {};
    const disabled=canEdit()?'':'disabled';
    const qtyDisabled=disabled || (!line.after.ok && !line.after.min?'disabled':'');
    const attrs=`data-group="${safe(group.id)}" data-id="${line.id}"`;
    if(line.restricted)return `<article class="sc-line"><div class="sc-change" role="status">${safe(line.reason)}</div>
      <button type="button" class="sc-back" data-action="merchant-remove" ${attrs} ${disabled}>إزالة الصنف غير المتاح</button></article>`;
    const key=lineKey(group.id,line.id);
    return `<article class="sc-line" data-line="${line.id}">
      <div class="sc-item">
        <span class="sc-photo">${catalogMedia({illustration:item.illustration,src:item.pic && assetBase+item.pic},item.title || '')}</span>
        <div><h3>${nameOf(line)}</h3>
          ${line.variant?`<small>${safe(line.variant)}</small>`:''}
          ${line.oem?`<small dir="ltr">${safe(line.oem)}</small>`:''}
          <small>${fitText(item.cars)}</small>
        </div>
        <button type="button" class="sc-remove" data-action="merchant-remove" ${attrs} ${disabled} aria-label="إزالة ${nameOf(line)}">${icon('trash',18)}</button>
      </div>
      <div class="sc-qty-row"><span>الكمية المدفوعة<small>الحد الأدنى ${qtyText(line.min)}</small></span>
        <div class="sc-qty">
          <button type="button" data-action="merchant-qty" ${attrs} data-delta="1" ${qtyDisabled} aria-label="زيادة كمية ${nameOf(line)}">${icon('plus',16)}</button>
          <input type="text" inputmode="numeric" autocomplete="off" class="sc-input" value="${safe(typed.get(key) ?? line.qty)}" data-action="merchant-qty-input" ${attrs} ${qtyDisabled} aria-label="الكمية المدفوعة من ${nameOf(line)}">
          <button type="button" data-action="merchant-qty" ${attrs} data-delta="-1" ${qtyDisabled} aria-label="إنقاص كمية ${nameOf(line)}">${icon('minus',16)}</button>
        </div>
      </div>
      <div class="sc-cost" aria-live="polite">${lineTotals(line,typed.has(key))}</div>
    </article>`;
  }
  function groupFooter(plan) {
    return `${plan.ok && !hasInvalid(plan)?`<div class="sc-row sc-total"><span>إجمالي المورّد</span><b>${dinar(plan.total)}</b></div>
      <p>${units(plan)}</p>`:plan.lines.every(line=>line.after.ok) && plan.reason?`<p role="alert">${safe(plan.reason)}</p>`:''}
      <button type="button" class="sc-action" data-action="supply-review" data-id="${safe(plan.id)}" ${canReview(plan)?'':'disabled'}>
        ${icon('list',16)} مراجعة طلب هذا المورّد
      </button>`;
  }
  function merchantGroup(plan) {
    const group=plan.group;
    return `<section class="cart-party cart-party--merchant sc-group" aria-labelledby="merchant-supplier-${safe(group.id)}" data-supplier="${safe(group.id)}">
      <header class="cart-party__header">
        <span class="cart-party__icon cart-party__icon--merchant">${icon('box',21)}</span>
        <div><h2 id="merchant-supplier-${safe(group.id)}">${safe(group.name)}</h2><p>${safe(group.area)}</p></div>
      </header>
      ${plan.lines.map(line=>merchantItem(group,line)).join('')}
      <div class="sc-group-foot">${groupFooter(plan)}</div>
    </section>`;
  }
  function statePanel(kind, roleName) {
    const permissionCopy = account === 'dual' && !dualRevoked
      ? 'بيانات الموردين وأسعارهم لا تظهر قبل اعتماد صفة التاجر. كمّل كتسوّق للزبون أو ارجع لحسابك.'
      : 'بيانات الموردين وأسعارهم لا تظهر قبل اعتماد صفة التاجر. ارجع إلى مساحة متجرك أو اطلب اعتماد الصفة.';
    const copy = {
      loading: ['جارٍ استعادة السلة', 'نجيب آخر نسخة محفوظة ونرتّبها حسب المتجر.'],
      error: ['ما قدرنا نحمّل السلة', 'صار عطل مؤقت. جرّب مرة ثانية، وإذا عندك نسخة محفوظة بنعرضها بدون ما نضيّع سياقك.'],
      permission: ['السلة متاحة للتاجر المقبول فقط', permissionCopy],
    }[state];
    const recovery = state === 'permission'
      ? account === 'dual' && !dualRevoked
        ? `<button class="cart-primary-action" type="button" data-action="switch-role" data-role="customer">${icon('cart', 17)}كمّل كتسوّق للزبون</button>`
        : `<button class="cart-primary-action" type="button" data-action="back">${icon('back', 17)}ارجع إلى متجري</button>`
      : `<button class="cart-primary-action" type="button" data-action="retry">${icon('ret', 17)}إعادة المحاولة</button>`;
    return `<section class="cart-state cart-state--${state}" role="${state === 'error' ? 'alert' : 'status'}"><span class="cart-state__icon">${icon(state === 'loading' ? 'clock' : state === 'permission' ? 'shield' : 'alert', 30)}</span><h2>${copy[0]}</h2><p>${copy[1]}</p>${recovery}<small class="cart-state__role">الدور الحالي: ${roleName}</small></section>`;
  }

  function customerSurface() {
    if (state === 'loading' || state === 'error') return statePanel(state, 'زبون');
    if (state === 'empty') return customerEmpty();
    if (basketFault) return '<section class="cart-state" role="alert"><h2>تعذّر حفظ السلة</h2><p>تحقّق من التخزين في هذا التبويب قبل إتمام الطلب.</p><button class="cart-primary-action" data-action="retry-basket">حاول مجدّدًا</button></section>';
    let unverified=false;
    try { unverified=window.retailOrders?.pending(); }
    catch { return '<section class="cart-state" role="alert"><h2>تعذّر التحقّق من الطلبات السابقة</h2><button class="cart-primary-action" data-action="retry-basket">حاول مجدّدًا</button></section>'; }
    if (unverified) return `<main class="cart-main cart-main--customer"><section class="sc-lost" role="alert">
      <h2>لم يصل ردّ التأكيد</h2><p>تحقّق من نتيجة الطلب السابق قبل المتابعة. لن نعيد إرساله.</p>
      <button class="sc-action" data-action="check-retail">مراجعة نتيجة الإرسال</button></section></main>`;
    const plan=bill(),readonly=offline();
    if(!customerItems.length)return `<main class="cart-main cart-main--customer">${undoPanel(readonly)}${customerEmpty()}</main>`;
    const stateBanner = state === 'guest'
      ? `<div class="cart-access-banner">${icon('user', 19)}<div><b>سلتك محفوظة كضيف</b><small>سجّل دخولك حتى تحفظ العنوان وتكمل الطلب.</small></div><button type="button" data-action="login">دخول</button></div>`
      : readonly
        ? `<div class="cart-inline-alert cart-inline-alert--offline">${icon('info', 17)}آخر نسخة موثوقة معروضة؛ التعديل والمتابعة مقفلان مؤقتًا.</div>`
        : '';
    return `<main class="cart-main cart-main--customer">${stateBanner}${undoPanel(readonly)}${unavailableItems(plan.missing,readonly)}
      ${!plan.ok && !plan.missing.length?'<div class="cart-inline-alert" role="alert">تعذّر حساب الإجمالي. راجع الكميات وحاول مجددًا.</div>':''}
      <div class="cart-parties">${plan.groups.map(group=>customerGroup(group,readonly)).join('')}</div>
      ${plan.groups.length?customerSummary(plan,readonly):''}</main>`;
  }


  const conditions='أجرة التوصيل على المورّد. يتم التسليم والدفع ضمن مسار الطلب في Spary.';
  function merchantSurface() {
    if(state==='permission' && flow?.canReadSupplyOrders()){
      const error=flow.specialtyAccess()?.error;
      return `<main class="cart-main cart-main--merchant"><section class="cart-state" role="status">
        <span class="cart-state__icon">${icon('box',30)}</span>
        <h2>${error?'تعذّر التحقّق من الاختصاصات':'لا يوجد اختصاص معتمد لمتجرك'}</h2>
        <p>${error?'تحقّق من بيانات الحساب ثم أعد المحاولة.':'لا يمكن عرض أصناف التوريد أو تأكيدها قبل اعتماد اختصاص مطابق. لم نحذف محتويات سلتك.'}</p>
        <button type="button" class="cart-primary-action" data-action="supplier-market">العودة إلى سوق التوريد</button>
      </section></main>`;
    }
    if (['loading','error','permission'].includes(state))return statePanel(state,'تاجر');
    if (cartError) return `<section class="cart-state"><h2>تعذّر فتح سلة التوريد</h2><p>${safe(cartError)}</p><button type="button" class="sc-action" data-action="retry">إعادة المحاولة</button></section>`;
    const lost=pending?`<section class="sc-lost" role="alert">
      <h2>لم يصل ردّ التأكيد</h2><p>${safe(pending.name)} · تحقّق من نتيجة الطلب دون إرساله مجددًا.</p>
      <button type="button" class="sc-action" data-action="supply-recover" ${offline()?'disabled':''}>تحقّق من الطلب</button>
      <p data-recovery-error tabindex="-1" hidden></p></section>`:'';
    const alert=offline()?'<div class="cart-inline-alert cart-inline-alert--offline" role="status">آخر نسخة محفوظة للقراءة فقط. يتوقف التعديل والتأكيد دون اتصال.</div>':'';
    if (!merchantGroups.length) return `<main class="cart-main cart-main--merchant">${alert}${lost || `<section class="cart-state cart-state--empty"><span class="cart-state__icon">${icon('box',30)}</span><h2>سلة التوريد فاضية</h2><p>افتح سوق الموردين لإضافة أصناف إلى سلة متجرك.</p><button class="cart-primary-action" type="button" data-action="supplier-market">افتح سوق الموردين${icon('chev',17)}</button></section>`}</main>`;
    let plans;
    try { plans=merchantGroups.map(group=>orders.review(group)); }
    catch (error) { cartError=error.message;return merchantSurface(); }
    return `<main class="cart-main cart-main--merchant sc-cart">
      ${alert}${lost}
      <section class="sc-guide">
        <h2>طلب مستقل لكل مورّد</h2><p>${conditions}</p>
        ${plans.length>1?`<div class="sc-jumps">${plans.map(plan=>`<button type="button" data-action="supply-jump" data-id="${safe(plan.id)}">${safe(plan.group.name)}${icon('chev',15)}</button>`).join('')}</div>`:''}
      </section>
      <div class="cart-parties">${plans.map(merchantGroup).join('')}</div>
      <button type="button" class="sc-back" data-action="supplier-market">متابعة تصفّح المورّدين${icon('chev',16)}</button>
    </main>`;
  }
  function reviewContent(plan,message='') {
    const panel=$('dialog.sc-dialog',app);
    if (!panel) return;
    activeReview=plan;
    const consent=plan.changed && plan.ok;
    panel.dataset.offline=String(offline());
    panel.innerHTML=`<div class="sc-heading">
      <div><small>مراجعة طلب التوريد</small><h2 id="sc-name" tabindex="-1">${safe(plan.group.name)}</h2></div>
      <button type="button" data-action="supply-close" aria-label="إغلاق المراجعة">${icon('x',19)}</button>
    </div>
    <div class="sc-check">
      <p class="sc-change" role="alert" data-review-error tabindex="-1" ${message?'':'hidden'}>${safe(message)}</p>
      ${merchantGroups.length>1?'<p>تؤكّد طلب هذا المورّد وحده. تبقى أصناف المورّدين الآخرين في السلة.</p>':''}
      ${plan.lines.map(line=>`<section class="sc-summary">
        <h3>${nameOf(line)}</h3>
        ${line.oem?`<small dir="ltr">${safe(line.oem)}</small>`:''}
        ${line.variant?`<small>${safe(line.variant)}</small>`:''}
        ${line.after.ok?`${difference(line)}
          <div class="sc-row"><span>${qtyText(line.qty)} × ${dinar(line.after.unit)}</span><b>${dinar(line.after.total)}</b></div>
          <div class="sc-units">${units(line.after)}</div>
        `:`<p class="sc-change">${safe(line.reason)}</p>`}
      </section>`).join('')}
      ${plan.ok?`<div class="sc-row sc-total"><span>إجمالي الدفع</span><b>${dinar(plan.total)}</b></div>
        <div class="sc-units">${units(plan)}</div>`:''}
      <p>${conditions}</p>
      ${consent?`<label class="sc-consent"><input type="checkbox" name="accept-changes">راجعت الفروقات وأوافق على السعر والكمية والهدية الحالية.</label>`:''}
    </div>
    <div class="sc-controls">
      <button type="button" class="sc-action" data-action="supply-confirm" ${!plan.ok || consent || offline()?'disabled':''}>تأكيد الطلب</button>
      <button type="button" class="sc-back" data-action="supply-close">رجوع</button>
    </div>`;
    $(message?'[data-review-error]':'#sc-name',panel).focus({preventScroll:true});
  }
  function showReview(button) {
    if (!canEdit() || !merchantAccess() || $('dialog.sc-dialog',app)) return;
    const group=merchantGroups.find(g=>g.id===button.dataset.id);
    if (!group) return;
    try {
      const plan=orders.review(group);
      const panel=document.createElement('dialog');
      panel.className='sc-dialog';
      panel.setAttribute('aria-labelledby','sc-name');
      panel.dir='rtl';
      app.append(panel);
      panel.addEventListener('close',()=>{
        panel.remove();
        activeReview=null;
        if (app.isConnected && role==='merchant' && !submitting) {
          loadSupply();
          render();
          $(`[data-action=supply-review][data-id="${CSS.escape(group.id)}"]`,app)?.focus({preventScroll:true});
        }
      },{once:true});
      panel.addEventListener('change',event=>{
        if (event.target.name==='accept-changes')$('[data-action=supply-confirm]',panel).disabled=!event.target.checked || offline() || !activeReview?.ok;
      });
      panel.addEventListener('click',event=>{
        const action=event.target.closest('button')?.dataset.action;
        if (action==='supply-close')panel.close();
        if (action==='supply-confirm')submitSupply(panel);
      });
      panel.showModal();
      reviewContent(plan);
    } catch (error) { toast(error.message); }
  }
  function showOrder(order) {
    flow.go('pages/MER-12-supplier-orders/index.html',{role:'merchant',mode:'merchant',account,created:'1',order:order.id});
  }
  function submitSupply(panel) {
    if (!merchantAccess())return syncSupply();
    if (submitting || !activeReview || !activeReview.ok) return;
    const accepted=!!$('[name=accept-changes]',panel)?.checked;
    if (activeReview.changed && !accepted)return;
    submitting=true;
    $('[data-action=supply-confirm]',panel).disabled=true;
    try {
      const response=orders.confirm(activeReview,{accepted,loseResponse:example==='lost'});
      if (response.pending) {
        panel.remove();
        submitting=false;
        activeReview=null;
        loadSupply();
        render();
        $('.sc-lost',app)?.scrollIntoView({block:'center',behavior:'instant'});
        $('[data-action=supply-recover]',app)?.focus({preventScroll:true});
      } else if (response.ok && response.order) showOrder(response.order);
      else throw Error('تعذّر التأكيد. راجع السلة ثم أعد المحاولة.');
    } catch (error) {
      submitting=false;
      if(error.review?.lines.some(line=>line.restricted) || !merchantAccess())return syncSupply();
      reviewContent(error.review || activeReview,error.message);
    }
  }
  function recoverSupply(button) {
    if (!pending || submitting || !merchantAccess())return;
    submitting=true;
    button.disabled=true;
    try { showOrder(orders.recover(pending.token)); }
    catch (error) {
      submitting=false;
      button.disabled=false;
      const alert=$('[data-recovery-error]',app);
      alert.textContent=error.message;
      alert.hidden=false;
      alert.focus();
    }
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
    if(role==='customer' && flow && !['loading','error','empty'].includes(state)) {
      // A restored page or a second preview may still show the old rows.
      // Never let a paint/price refresh put them back after submission.
      if (observedBasket!==JSON.stringify(flow.read('basket'))) {
        customerItems.splice(0,customerItems.length,...savedBasket());
        removed=readRemoved();
      }
      basketFault=!flow.save('basket',customerItems);
      observedBasket=JSON.stringify(flow.read('basket'));
    }
    if (options.syncUrl !== false) {
      const current = new URL(location.href);
      current.searchParams.delete('basket');
      current.searchParams.delete('order');
      current.searchParams.delete('supply');
      current.searchParams.delete('supplyOrder');
      history.replaceState(history.state,'',current);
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

  function navigate(action,store) {
    if(!flow)return;
    const extra={account,role,mode:role,persona:state==='guest' && !params.has('persona')?'guest':undefined,scenario:retailCatalog.demo?'active':undefined};
    if(action==='login'||action==='primary'){
      if(role!=='customer' || offline() || state==='permission')return;
      if (observedBasket!==JSON.stringify(flow.read('basket')) || basketFault) return render();
      if(action==='login'||state==='guest'||params.get('persona')==='guest'){
        if(!dispatch('login'))flow.go('index.html',{...extra,screen:'auth',frame:1,state:'phone',from:'checkout'});
        return;
      }
      if(!customerItems.length || !bill().ok){render();return;}
      const proceed=()=>{if(!dispatch('primary'))flow.go('pages/CUS-06-checkout/index.html',{...extra,state:'default'});};
      if(window.listingInquiry)return listingInquiry.guard(customerItems,proceed);
      return proceed();
    }
    const routes={browse:'pages/CUS-14-products/index.html','browse-offers':'pages/CUS-04-offers/index.html','continue-store':'pages/MER-03-merchant-public-store/index.html','supplier-market':'pages/MER-11-supplier-market/index.html',notifications:'pages/SH-07-notifications/index.html'};
    if(routes[action])flow.go(routes[action],{...extra,from:'cart',store,cartState:state==='guest'?'guest':undefined});
  }
  function wire() {
    $('[data-action=retry-basket]',app)?.addEventListener('click',render);
    $('[data-action=check-retail]',app)?.addEventListener('click',()=>flow.go('pages/CUS-06-checkout/index.html',{account,role:'customer',mode:'customer'}));
    $$('[data-action="switch-role"]', app).forEach(button => button.addEventListener('click', () => {
      if(dualRevoked || account!=='dual')return;
      const nextRole = button.dataset.role;
      role = nextRole;
      state = ['offline','loading','error'].includes(state) ? state : nextRole === 'merchant' && requestedState === 'permission' ? 'permission' : 'default';
      updateUrl(role);
      loadSupply();
      render();
    }));
    $$('[data-action=cart-detail]',app).forEach(button=>button.addEventListener('click',()=>{
      const id=Number(button.dataset.id),store=button.dataset.store;
      if(product(id)?.tr!==store || dispatch('cart-detail',{id,store}))return;
      flow.go('pages/CUS-03-part-detail/index.html',{item:id,store,from:'cart',cartState:state==='guest'?'guest':undefined});
    }));
    $$('[data-action=qty]',app).forEach(button=>button.addEventListener('click',()=>{
      const row=customerItems.find(r=>r.id===Number(button.dataset.id));
      if(!row || offline() || product(row.id)?.cond==='used')return;
      const qty=Math.max(1,row.qty+Number(button.dataset.delta));
      if(!Number.isSafeInteger(qty))return toast('راجع الكمية.');
      row.qty=qty;
      render();
      const active=app.querySelector(`[data-action=qty][data-id="${row.id}"][data-delta="${button.dataset.delta}"]`);
      if(active?.disabled)app.querySelector(`[data-action=qty][data-id="${row.id}"]:enabled`)?.focus({preventScroll:true});
    }));
    $$('[data-action=remove]',app).forEach(button=>button.addEventListener('click',()=>{
      const index=customerItems.findIndex(r=>r.id===Number(button.dataset.id));
      if(index<0 || offline())return;
      const [row]=customerItems.splice(index,1),item=product(row.id);
      if(item){
        removed=removed.filter(r=>r.id!==row.id);
        removed.unshift({id:row.id,qty:row.qty,store:item.tr,unit:productPrice(item),index});
        saveRemoved();
      }
      dispatch('remove',{id:row.id});
      render();
      const target=$('[data-action=restore],[data-action=primary],[data-action=browse]',app);
      target?.focus({preventScroll:true});
      target?.scrollIntoView({block:'nearest'});
    }));
    $$('[data-action=restore]',app).forEach(button=>button.addEventListener('click',()=>{
      const id=Number(button.dataset.id),row=removed.find(r=>r.id===id);
      if(!row || offline())return;
      const item=product(id);
      if(!item || item.tr!==row.store){render();return toast('لم تعد القطعة متاحة.');}
      if(productPrice(item)!==Number(button.dataset.unit)){render();return toast('تغيّر سعر الوحدة. راجع السعر قبل الاستعادة.');}
      if(!customerItems.some(r=>r.id===id)){
        customerItems.splice(row.index,0,{id,qty:item.cond==='used'?1:row.qty});
        dispatch('restore',{id});
      }
      removed=removed.filter(r=>r.id!==id);
      saveRemoved();
      render();
      const target=$(`[data-action=cart-detail][data-id="${id}"]`,app);
      target?.focus({preventScroll:true});
      target?.closest('.cart-item')?.scrollIntoView({block:'nearest'});
      toast('استعدت القطعة بالسعر الحالي');
    }));

    $$('[data-action=supply-review]',app).forEach(button=>button.addEventListener('click',()=>showReview(button)));
    $$('[data-action=supply-jump]',app).forEach(button=>button.addEventListener('click',()=>{
      const heading=$('#merchant-supplier-'+CSS.escape(button.dataset.id),app);
      if(heading){heading.tabIndex=-1;heading.focus({preventScroll:true});heading.scrollIntoView({block:'start'});}
    }));
    $('[data-action=supply-recover]',app)?.addEventListener('click',event=>recoverSupply(event.currentTarget));
    function updateLine(control,value) {
      if (!canEdit()) return;
      const id=Number(control.dataset.id),key=lineKey(control.dataset.group,id);
      const groups=structuredClone(merchantGroups);
      const group=groups.find(row=>row.id===control.dataset.group);
      const entry=group?.items.find(line=>line.id===id);
      if (!entry) return;
      const qty=listingPricing.count(value);
      if(!qty || qty>9999) typed.set(key,value);
      else {
        typed.delete(key);
        entry.qty=qty;
        if (!saveSupply(groups))return;
      }
      const plan=orders.review(group);
      const line=plan.lines.find(row=>row.id===id);
      const part=control.closest('.sc-line');
      const field=$('.sc-input',part);
      if (control!==field)field.value=value;
      field.setAttribute('aria-invalid',String(typed.has(key) || !line.after.ok));
      const cost=$('.sc-cost',part),expanded=$('details',cost)?.open;
      cost.innerHTML=lineTotals(line,typed.has(key));
      if(expanded && $('details',cost))$('details',cost).open=true;
      const foot=$('.sc-group-foot',control.closest('.sc-group'));
      foot.innerHTML=groupFooter(plan);
      $('[data-action=supply-review]',foot).addEventListener('click',event=>showReview(event.currentTarget));
      const badge=$('.cart-topbar__meta span',app);
      if(badge)badge.textContent=typed.size?'راجع الكميات':SparyCount.text(groups.reduce((s,g)=>s+itemCount(g.items),0),'unit');
    }
    $$('[data-action=merchant-qty]',app).forEach(button=>button.addEventListener('click',()=>{
      const current=listingPricing.count($('.sc-input',button.closest('.sc-line')).value);
      updateLine(button,Math.min(9999,Math.max(1,current+Number(button.dataset.delta))));
    }));
    $$('[data-action=merchant-qty-input]',app).forEach(input=>{
      input.addEventListener('input',()=>updateLine(input,input.value));
      input.addEventListener('keydown',event=>{
        if(event.key!=='Enter')return;
        event.preventDefault();
        const review=$('[data-action=supply-review]',input.closest('.sc-group'));
        if (review && !review.disabled)review.focus();
      });
    });
    $$('[data-action=merchant-remove]',app).forEach(button=>button.addEventListener('click',()=>{
      const groups=structuredClone(merchantGroups);
      const group=groups.find(g=>g.id===button.dataset.group);
      if (!group) return;
      const id=Number(button.dataset.id);
      group.items=group.items.filter(line=>line.id!==id);
      if (!saveSupply(groups.filter(g=>g.items.length)))return;
      typed.delete(lineKey(group.id,id));
      render();
      const target=$(`[data-supplier="${CSS.escape(group.id)}"] .sc-input`,app) || $('.sc-input,[data-action=supplier-market]',app);
      target?.focus({preventScroll:true});
      toast('أُزيل الصنف من عربة التوريد');
    }));
    $$('[data-action="retry"]', app).forEach(button => button.addEventListener('click', () => {
      state=role==='customer' && params.get('persona')==='guest'?'guest':'default';
      if(role==='merchant') {
        if (options.syncUrl!==false && requestedState==='error') {
          const clean=new URL(location.href);
          clean.searchParams.set('state','default');
          history.replaceState(history.state,'',clean);
        }
        loadSupply();
      }
      render();
      if(!cartError)toast('تم تحديث السلة');
    }));
    $$('[data-action="primary"]', app).forEach(button => button.addEventListener('click', () => {
      navigate('primary');
    }));
    $$('[data-action="login"], [data-action="browse"], [data-action="browse-offers"], [data-action="supplier-market"], [data-action="continue-store"]', app).forEach(button => button.addEventListener('click', () => {
      if (button.dataset.action!=='login' && dispatch(button.dataset.action, { store: button.dataset.store })) return;
      navigate(button.dataset.action,button.dataset.store);
    }));
    $$('[data-action="back"]', app).forEach(button => button.addEventListener('click', () => {
      if (dispatch('back')) return;
      if (history.length > 1) history.back();
    }));
  }


  function syncSupply() {
    if(!app.isConnected || role!=='merchant')return;
    const panel=$('.sc-dialog',app);
    if(!merchantAccess()){
      panel?.remove();
      activeReview=null;
      state='permission';
    } else if (panel && !submitting) {
      const group=flow.read('supply',[])?.find(g=>g.id===activeReview.id);
      if(group) {
        const fresh=orders.review(group);
        if(fresh.lines.some(line=>line.restricted)){
          panel.remove();
          activeReview=null;
          loadSupply();
          render();
          return;
        }
        const changed=JSON.stringify(fresh)!==JSON.stringify(activeReview);
        if (changed || panel.dataset.offline!==String(offline()))
          reviewContent(fresh,offline()?'انقطع الاتصال. لم نرسل الطلب.':changed?'تغيّرت السلة أو الشروط. راجع التفاصيل مجددًا.':'عاد الاتصال. راجع طلبك قبل التأكيد.');
        return;
      }
      panel.remove();
      activeReview=null;
    }
    submitting=false;
    loadSupply();
    render();
  }
  const abort=new AbortController();
  document.addEventListener('spary:specialties',syncSupply,{signal:abort.signal});
  window.addEventListener('storage',e=>{if(e.key?.startsWith('spary-specialties:'))syncSupply();},{signal:abort.signal});
  const stopDelivery=window.retailDelivery?.watch?.(()=>{
    if(!dispose() && role==='customer')render();
  });
  const dispose=()=>{
    if (app.isConnected) return false;
    stopDelivery?.();
    abort.abort();
    return true;
  };
  for (const name of ['offline','online','pageshow'])window.addEventListener(name,event=>{
    if(dispose() || name==='pageshow' && !event.persisted)return;
    if(role==='customer'){
      if(event.type==='pageshow'){
        customerItems.splice(0,customerItems.length,...savedBasket());
        removed=readRemoved();
      }
      render();
    } else syncSupply();
  },{signal:abort.signal});
  document.addEventListener('visibilitychange',()=>{
    if(!dispose() && !document.hidden)syncSupply();
  },{signal:abort.signal});
  document.addEventListener('spary:rolechange',event=>{
    if(dispose())return;
    if(account==='dual' && !event.detail?.capabilities?.includes('merchant')){
      dualRevoked=true;
      if(role==='customer')render();
    }
    if(role==='merchant' && !merchantAccess())syncSupply();
  },{signal:abort.signal});
  loadSupply();
  if (options.surface!=='workflow' && window.retailCatalog) retailCatalog.watch(()=>{
    if (role!=='customer') return;
    render();
  });
  render();
  return { render, getState: () => ({ account, role, state }) };
  }

  window.mountCartPage = mountCartPage;
  const standaloneApp = document.querySelector('#cart-app');
  if (standaloneApp) mountCartPage({ app: standaloneApp });
})();
