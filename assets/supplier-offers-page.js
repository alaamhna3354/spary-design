'use strict';

(() => {
  const app = document.querySelector('#supplier-offers-app');
  if (!app) return;

  const params = new URLSearchParams(location.search);
  const esc = value => String(value ?? '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
  const latinize = value => String(value ?? '').replace(/[٠-٩]/g, digit => String(digit.charCodeAt(0) - 0x0660)).replace(/[۰-۹]/g, digit => String(digit.charCodeAt(0) - 0x06f0));
  const image = name => `../../assets/${name}`;
  const route = path => window.location.assign(SparyRoleContext.link(path));
  const iconPaths = {
    search: '<circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/>',
    arrowRight: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    tag: '<path d="M20 13.5 13.5 20 4 10.5V4h6.5L20 13.5Z"/><circle cx="8" cy="8" r="1"/>',
    gift: '<rect x="4" y="10" width="16" height="10" rx="1.5"/><path d="M12 10v10M3 7h18v3H3zM12 7H8.5a2.5 2.5 0 1 1 2.5-2.5V7ZM12 7h3.5A2.5 2.5 0 1 0 13 4.5V7Z"/>',
    box: '<path d="M3 7.5 12 3l9 4.5v9L12 21l-9-4.5z"/><path d="M3 7.5 12 12l9-4.5M12 12v9"/>',
    store: '<path d="M4 9l1.5-5h13L20 9M4 9v11h16V9M4 9h16M9 20v-6h6v6"/>',
    clipboard: '<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4V3h6v1M8 9h8M8 13h8M8 17h5"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/>',
    bell: '<path d="M6 16v-5a6 6 0 0 1 12 0v5l1.5 2h-15zM10 20.5a2 2 0 0 0 4 0"/>',
    search: '<circle cx="10.8" cy="10.8" r="6.8"/><path d="m16 16 4.3 4.3"/>',
    edit: '<path d="M4 20h4l10.5-10.5a2.1 2.1 0 0 0-4-4L4 16v4zM13.5 6.5l4 4"/>',
    check: '<path d="m5 12 4.2 4.2L19 6.5"/>',
    alert: '<path d="M12 4 21 20H3L12 4Z"/><path d="M12 9v4M12 17h.01"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    close: '<path d="m6 6 12 12M18 6 6 18"/>',
    chevron: '<path d="m15 5-7 7 7 7"/>',
    shield: '<path d="M12 3 20 6v5c0 5-3.2 8.3-8 10-4.8-1.7-8-5-8-10V6l8-3Z"/><path d="m8.5 12 2.2 2.2 4.8-4.8"/>',
    lock: '<rect x="4" y="10" width="16" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>',
    retry: '<path d="M20 11a8 8 0 0 0-14.2-4.9L4 8M4 4v4h4M4 13a8 8 0 0 1 14.2 4.9L20 16M20 20v-4h-4"/>'
  };
  const ico = (name, size = 18, className = '') => `<svg class="supplier-offers-icon ${className}" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${iconPaths[name] || ''}</svg>`;

  let products = window.supplierListings.offers();
  const supplierOfferTagInfo = product => {
    const rawCondition = String(product.condition || '').toLowerCase();
    const condition = (rawCondition === 'used' || rawCondition === 'مستعملة') ? 'used' : 'new';
    const rawAuth = String(product.originality || '').toLowerCase();
    const auth = (rawAuth === 'agency' || rawAuth === 'وكالة') ? ['agency', 'وكالة', 'shield'] : (rawAuth === 'original' || rawAuth === 'أصلي') ? ['agency', 'أصلي', 'shield'] : ['commercial', 'trader', 'تجاري'].includes(rawAuth) ? ['trader', 'تجاري', 'store'] : (rawAuth === 'baladi' || rawAuth === 'local' || rawAuth === 'بلدي') ? ['baladi', 'بلدي', 'store'] : (rawAuth === 'aftermarket' || rawAuth === 'first' || rawAuth === 'nakhb' || rawAuth === 'نخب أول') ? (condition === 'used' ? ['baladi', 'بلدي', 'store'] : ['first', 'نخب أول', 'store']) : null;
    const tags = [{ kind: condition, label: condition === 'new' ? 'جديدة' : 'مستعملة', icon: condition === 'new' ? 'tag' : 'clock' }];
    if (auth) tags.push({ kind: auth[0], label: auth[1], icon: auth[2] });
    if (product.warranty && product.warranty !== 'بلا كفالة') tags.push({ kind: 'warranty', label: `كفالة ${product.warranty}`, icon: 'shield' });
    if (product.universal || /قطعة عامة|كل السيارات|معظم السيارات|\bعام\b/.test(String(product.fit || ''))) tags.push({ kind: 'universal', label: 'قطعة عامة', icon: 'box' });
    return tags;
  };
  const supplierOfferTags = product => supplierOfferTagInfo(product).map(tag => `<span class="supplier-offers-product-tag supplier-offers-product-tag--${tag.kind}">${ico(tag.icon, 11)}<span>${esc(tag.label)}</span></span>`).join('');
  const selectedProduct = () => products.find(product => product.id === Number(selectedId));
  let timer;
  const say = message => {
    toast = message;
    render();
    clearTimeout(timer);
    timer = window.setTimeout(() => { toast = ''; app.querySelector('.supplier-offers-feedback')?.remove(); },3200);
  };

  const header = () => `<header class="supplier-offers-header supplier-catalog-topbar supplier-surface-header"><button class="supplier-offers-header__back supplier-catalog-back supplier-surface-header__back" type="button" data-action="back" aria-label="العودة إلى مساحة المورد">${ico('arrowRight', 21)}</button><div class="supplier-surface-header__brand" aria-label="Spary">${typeof LOCKUP === 'string' ? LOCKUP : '<span class="supplier-surface-header__brand--word">Spary</span>'}</div><div class="supplier-surface-header__actions">${SparyBell.button('supplier',ico('bell', 19),'surface-top-action surface-top-action--accent surface-top-action--notification')}</div></header>`;
  const dock = () => `<nav class="dock supplier-dock" aria-label="تنقل المورد"><button class="nav-item" type="button" data-action="catalog">${ico('box', 22)}<span class="nav-label">الكتالوج</span></button><button class="nav-item" type="button" data-action="offers" aria-current="page">${ico('tag', 22)}<span class="nav-label">العروض</span></button><button class="nav-item nav-home" type="button" data-action="home"><span class="home-disc">${ico('store', 40)}</span><span class="nav-label">المورد</span></button><button class="nav-item" type="button" data-action="orders">${ico('clipboard', 22)}<span class="nav-label">الطلبات</span></button><button class="nav-item" type="button" data-action="account">${ico('user', 22)}<span class="nav-label">حسابي</span></button></nav>`;
  const runtime = kind => {
    const copy = ['permission','unauthorized'].includes(kind) ? ['lock', 'العروض للمورد المقبول فقط', 'تأكد من اختيار حساب المورّد المقبول.'] : kind === 'offline' ? ['alert', 'أنت دون اتصال', 'نعرض آخر نسخة محفوظة للقراءة فقط، ولا نحفظ تغييرات قبل عودة الشبكة.'] : ['alert', 'ما قدرنا نفتح العروض', 'صار عطل مؤقت. جرّب مرة ثانية عندما تصبح الخدمة متاحة.'];
    return `<main class="supplier-offers-main"><section class="supplier-offers-state" role="${kind === 'error' ? 'alert' : 'status'}"><span class="supplier-offers-state__icon">${ico(copy[0], 31)}</span><h2>${copy[1]}</h2><p>${copy[2]}</p><button class="supplier-offers-primary" type="button" data-action="retry">إعادة المحاولة${ico('retry', 16)}</button></section></main>`;
  };
  const fitText = product => esc(product.fit).replace(/\d{4}(?:[–-]\d{4})?(?:،\s*\d{4}(?:[–-]\d{4})?)*/g,'<bdi dir="ltr">$&</bdi>');
  const identity = product => product ? `<strong>${esc(product.name)}</strong> ${product.oem ? `<bdi dir="ltr">${esc(product.oem)}</bdi>` : ''}<br>${fitText(product)}` : '';
  const eligible = query => {
    const match = partSearch.matcher(query);
    return products.filter(row => row.status === 'published' && [row.oem,row.sellerCode,row.supplierCode].some(code=>match(code,[row.name,row.brand,row.fit])));
  };
  const options = matches => `<option value="">${matches.length ? 'اختر قطعة منشورة' : 'لا توجد قطع مطابقة'}</option>` +
    matches.map(row => {
      const detail = row.oem || row.variant || row.brand || row.sellerCode || row.supplierCode;
      return `<option value="${row.id}" ${row === selectedProduct() ? 'selected' : ''}>${esc(row.name)}${detail ? ' — ⁨' + esc(detail) + '⁩' : ''}</option>`;
    }).join('');

  const pricing = window.listingPricing;
  const titles = {tiers:'الأسعار', pricing:'الخصم', bonus:'البونص', banners:'البانرات'};
  const kinds = Object.keys(titles);
  const kindOf = key => kinds.includes(key) ? key : 'pricing';
  let activeTab = kindOf(params.get('tab') || (params.get('scenario') === 'active' ? 'pricing' : 'tiers'));
  let state = params.get('state') || 'default';
  let editorKind = null, selectedId = null, confirmKind = null, confirmId = null;
  let toast = '', query = '', draft = null, discard = null, acknowledge = false;
  const money = n => Number(n).toFixed(3);
  const bill = n => `<bdi dir="ltr">${money(n)}</bdi> د.أ`;
  const minimum = product => Number(product.min) || 1;
  const tiersOf = product => product.catalogTiers?.length ? product.catalogTiers : [{min:minimum(product),price:product.basePrice}];
  const live = (p,kind) => kind === 'pricing' ? p.pricingActive : kind === 'bonus' ? p.bonusActive : false;
  const active = (p,kind) => kind === 'tiers' ? p.status === 'published' : live(p,kind);
  const endOf = (p,kind) => String(p[kind+'Expiry'] || '').replace(/^(?:ينتهي\s+)+/,'').trim();
  const expiryLabel = (p,kind) => {
    const end = endOf(p,kind);
    return !end || end === 'لا ينتهي' ? 'لا ينتهي' : `ينتهي <bdi>${esc(end)}</bdi>`;
  };
  const tabs = (kind,inside=false) => `<div role="tablist" aria-label="الأسعار والعروض" class="${inside ? 'supplier-offers-create-types' : 'supplier-offers-tabs'}">
    ${kinds.filter(key=>!inside || key!=='banners').map(key=>`<button type="button" role="tab" aria-selected="${key===kind}" data-action="${inside ? 'create-kind' : 'tab'}" data-kind="${key}" data-tab="${key}">${titles[key]}</button>`).join('')}
  </div>`;
  const currentOffer = (p,kind) => {
    if (kind === 'pricing') return p.legacyPricing ? 'عرض سعر سابق' : `خصم <bdi dir="ltr">${esc(p.discount)}%</bdi>`;
    return 'بونص';
  };
  const summary = (p,kind) => {
    if (kind === 'bonus') {
      const row=p.bonus[0];
      if (p.bonus.length>1) return `<details class="price-schedule price-summary">
        <summary>شرائح البونص · ${p.bonus.length}</summary>
        ${p.bonus.map(b=>`<div>من ${b.min}<b>${b.qty} مجانًا</b></div>`).join('')}
      </details>`;
      return `<div class="sup-bonus">${ico('gift',16)}عند شراء ${row.min} تحصل على ${row.qty} مجانًا</div>`;
    }
    const base=tiersOf(p);
    const quoted = pricing.quote(p,minimum(p));
    const amount=kind === 'pricing' && quoted.ok ? quoted.unit : base[0].price;
    if (base.length>1) return `<details class="price-schedule price-summary">
      <summary>شرائح السعر · ${base.length}<b>من ${bill(kind==='pricing'?pricing.quote(p,base.at(-1).min).unit:base.at(-1).price)}</b></summary>
      ${base.map(row=>`<div>من كمية ${row.min}<b>${bill(kind==='pricing'?pricing.quote(p,row.min).unit:row.price)}</b></div>`).join('')}
    </details>`;
    return `<div class="sup-single-price"><span>سعر الوحدة</span><b>${bill(amount)}</b></div>`;
  };
  const productCard = product => {
    const ordinary = activeTab === 'tiers';
    const status = ordinary ? (product.priceLocked ? 'السعر مقفل' : '') : currentOffer(product,activeTab);
    const media = product.photoPending && !product.imageSrc && !product.illustration && !product.image
      ? '<span class="catalog-illustration is-unavailable">الصورة قيد المراجعة</span>'
      : catalogMedia({src:product.imageSrc || (product.image && image(product.image)),illustration:product.illustration},product.name);
    return `<article class="sup-card merchant-commercial-supplier-card supplier-offers-product-card" data-product-id="${product.id}" data-listing-key="${esc(product.listingKey)}">
      <span class="sup-photo">${media}${status ? `<span class="sup-pct" dir="rtl">${product.status === 'published' ? status : 'مخفية'}</span>` : ''}</span>
      <div class="supplier-offers-product-tags" aria-label="حالات القطعة">${supplierOfferTags(product)}</div>
      <b class="sup-name">${esc(product.name)}</b>
      <span class="sup-from">${ico('box',13)}${product.status === 'published' ? 'من كتالوجك' : 'مخفية عن التجار'}${product.demoOffer?' · مثال':''}</span>
      <span class="sup-fit"><span class="sup-fit__vehicle">${fitText(product)}</span>
        ${product.oem ? `<span class="sup-oem" dir="ltr"><span class="sup-oem__label">OEM</span><b>${esc(product.oem)}</b></span>` : ''}
      </span>
      ${summary(product,activeTab)}
      ${ordinary ? '' : `<span class="sup-ends">${ico('clock',12)} ${expiryLabel(product,activeTab)}</span>`}
      <div class="supplier-offers-product-actions">
        <button type="button" class="sup-go" data-action="edit" data-kind="${activeTab}" data-id="${product.id}" ${product.status!=='published'?'disabled':''}>
          ${ordinary ? (product.priceLocked?'مراجعة الأسعار':'تعديل الأسعار'):'إدارة العرض'} ${ico('edit',14)}
        </button>
        ${ordinary?'':stopButton(product,activeTab)}
      </div>
    </article>`;
  };
  const stopButton = (p,kind) => `<button type="button" class="supplier-offers-cancel" data-action="cancel-offer" data-kind="${kind}" data-id="${p.id}">إيقاف ${titles[kind]}</button>`;

  function start(kind,id) {
    selectedId = id;
    editorKind = kind;
    query = '';
    discard = null;
    acknowledge = false;
    const p = selectedProduct();
    draft = null;
    if (!p) return;
    const end = live(p,kind) ? endOf(p,kind) : '';
    const gift = kind === 'bonus';
    const rows = gift
      ? (p.bonusActive ? p.bonus.map(row=>[String(row.min),String(row.qty)]) : [['','']])
      : tiersOf(p).map(row=>[String(row.min),money(row.price)]);
    draft = {
      rows, paid:String(gift && p.bonusActive ? p.bonus[0].min : minimum(p)),
      discount:p.pricingActive && p.discount ? String(p.discount) : '',
      dated:!!end && end !== 'لا ينتهي', expiry:end, dirty:false
    };
  }
  function change(kind,id) {
    if (draft?.dirty) { discard={kind,id}; return render(); }
    start(kind,id);
    render();
  }
  const parse = (value,integer=false) => {
    const text=latinize(value).trim().replace(/[٫,]/g,'.');
    return (integer ? /^\d+$/ : /^\d+(?:\.\d{1,3})?$/).test(text) && Number(text)<=99999999 ? Number(text) : 0;
  };
  const blocked = (p,kind) => p.priceLocked && (kind==='tiers' || !live(p,kind));
  function candidate(p,kind) {
    const bad = (message,field) => ({message,field});
    const values = {...p};
    if (blocked(p,kind)) return {values};
    if (kind === 'pricing' && !p.pricingActive) {
      const pct=parse(draft.discount);
      if (!pct || pct>=100) return bad('أدخل نسبة أكبر من صفر وأقل من 100، حتى ثلاث خانات عشرية.','discount');
      values.discount=pct;
      values.pricingActive=true;
      values.expiredPricing=false;
      values.legacyPricing=false;
      for (const row of tiersOf(p)) {
        const q=pricing.quote(values,row.min);
        if (!q.ok || q.unit>=row.price) return bad('اختر نسبة تعطي سعرًا أقل وموجبًا بعد التقريب.','discount');
      }
    }
    if (kind!=='pricing') {
      const gift=kind==='bonus';
      const rows=[];
      for (const [i,raw] of draft.rows.entries()) {
        const min=parse(raw[0],true), amount=parse(raw[1],gift);
        const quantity=(gift?'buy':'qty')+i;
        if (min < minimum(p)) return bad(`أدخل كمية صحيحة من ${minimum(p)} فما فوق.` ,quantity);
        if (!gift && !i && min!==minimum(p)) return bad(`تبدأ الشريحة الأولى من حد الصنف ${minimum(p)}.`,quantity);
        if (i && min<=rows.at(-1).min) return bad('أدخل كمية أكبر من الشريحة السابقة.',quantity);
        if (gift && !amount) return bad('أدخل عددًا صحيحًا للهدية أكبر من صفر.','get'+i);
        if (!gift && !amount) return bad('أدخل سعرًا موجبًا حتى ثلاث خانات عشرية.','price'+i);
        if (!gift && i && amount>=rows.at(-1).price) return bad('أدخل سعرًا أقل من الشريحة السابقة.','price'+i);
        rows.push(gift ? {min,qty:amount} : {min,price:amount});
      }
      if (gift) Object.assign(values,{bonus:rows,bonusActive:true,expiredBonus:false});
      else Object.assign(values,{catalogTiers:rows,basePrice:rows[0].price});
    }
    if (kind!=='tiers') {
      const date=draft.dated ? draft.expiry : '';
      if (draft.dated && (!pricing.validDate(date) || date<pricing.today()))
        return bad('اختر تاريخ اليوم أو تاريخًا لاحقًا.','expiry');
      values.expiry=date;
      values[kind+'Expiry']=date;
    }
    return {values};
  }

  const field = (name,title,value,integer=false,locked=false) => `<label class="price-field">
    <span>${title}</span><input dir="ltr" autocomplete="off" name="${name}" inputmode="${integer?'numeric':'decimal'}"
    value="${esc(value)}" ${locked?'readonly':''} placeholder="${integer?'—':'0.000'}">
  </label>`;
  const rowEditor = (p,gift) => {
    const fixed = gift && p.bonusActive;
    return `<p class="price-help">${gift ? 'تُضاف هدية أعلى شريحة مستحقة مرة واحدة من القطعة نفسها.' : 'حدّ الطلب هو بداية السعر الأول. أضف شريحة لسعر أقل عند كمية أكبر.'}</p>
      ${draft.rows.map(([qty,value],i)=>`<div class="price-row" data-row="${i}">
        ${field((gift?'buy':'qty')+i, gift?'من كمية مدفوعة':'من كمية', qty,true,fixed || (!gift && i===0))}
        ${field((gift?'get':'price')+i, gift?'الهدية':'سعر الوحدة · د.أ', value,gift)}
        ${!fixed && (i>0 || (gift && draft.rows.length>1)) ? `<button type="button" class="price-remove" data-index="${i}" data-action="remove-row" aria-label="حذف الشريحة ${i+1}">${ico('close',18)}</button>` : ''}
      </div>`).join('')}
      ${fixed ? '' : `<button type="button" class="price-add" data-action="add-row" ${draft.rows.length>=20?'disabled':''}>
        ${draft.rows.length>=20?'اكتملت 20 شريحة':ico('plus',16)+' إضافة شريحة '+(gift?'بونص':'سعر')}</button>`}`;
  };
  function duration() {
    return `<div class="price-duration"><strong>مدة العرض</strong>
      <div class="price-toggle">
        <button type="button" data-action="duration" data-value="never" aria-pressed="${!draft.dated}">لا ينتهي</button>
        <button type="button" data-action="duration" data-value="dated" aria-pressed="${draft.dated}">تحديد تاريخ</button>
      </div>
      ${draft.dated ? `<label class="price-field"><span>آخر يوم للعرض</span><input name="expiry" type="date" dir="ltr" min="${pricing.today()}" value="${esc(draft.expiry)}"></label>` : ''}
    </div>`;
  }
  function schedule(p) {
    return `<details class="price-schedule"><summary>أسعار الكمية · ${tiersOf(p).length}</summary>
      ${tiersOf(p).map(row=>`<div>من ${row.min}<b>${bill(row.price)}</b></div>`).join('')}
    </details>`;
  }
  const preview = (p,kind) => {
    const {message,values}=candidate(p,kind);
    if (message) return `<p>${esc(message)}</p>`;
    const q=pricing.quote(values,draft.paid);
    if (!q.ok) return `<p>أدخل كمية صحيحة من ${minimum(p)} فما فوق للمعاينة.</p>`;
    return `<div>سعر الوحدة <b data-unit>${bill(q.unit)}</b></div>
      ${values.bonusActive ? `<div>الهدية <b data-free>${q.free}</b></div><div>تستلم <b data-received>${q.received}</b></div>` : ''}
      <div>إجمالي ${q.paid} مدفوعة <b data-total>${bill(q.total)}</b></div>`;
  };
  function fields(p,kind) {
    const locked = blocked(p,kind);
    const offers = ['pricing','bonus'].filter(k=>live(p,k));
    const controls = kind==='pricing' ?
      p.legacyPricing && p.pricingActive ? '<p>هذا العرض محفوظ بأسعاره السابقة دون نسبة موحّدة.</p>' :
        field('discount','نسبة الخصم %',draft.discount,false,p.pricingActive)
      : rowEditor(p,kind==='bonus');
    return `${p.priceLocked ? `<div class="price-lock"><b>${ico('lock',16)}السعر مقفل أثناء العرض</b>
      <span>أوقف العرض أو انتظر انتهاءه لتعديل الأسعار والحدّ أو تغيير نوع العرض.</span>
      ${offers.map(k=>`<div class="price-active"><span>${currentOffer(p,k)}<br>${expiryLabel(p,k)}</span>${stopButton(p,k)}</div>`).join('')}
    </div>` : ''}
    ${kind!=='tiers' || locked ? schedule(p) : ''}
    ${locked ? '' : controls+(kind==='tiers' ? '' : duration())}
    <section class="price-preview"><b>معاينة الشراء</b>
      ${field('paid','الكمية المدفوعة',draft.paid,true)}
      <div data-preview aria-live="polite">${preview(p,kind)}</div>
    </section>
    ${locked ? '' : `${kind!=='tiers' && !p.priceLocked ? '<p class="price-help">يُقفل السعر والحدّ والشرائح حتى توقف العرض أو ينتهي.</p>':''}
      <div class="supplier-offers-sheet__actions">
        <button class="supplier-offers-primary" type="submit">${kind==='tiers'?'حفظ الأسعار':live(p,kind)?'حفظ التعديل':'تفعيل '+titles[kind]}</button>
        <button class="supplier-offers-secondary" type="button" data-action="close-editor">إغلاق</button>
      </div>`}`;
  }
  const confirmActions = (action,yes,back,no) => `<div class="supplier-offers-sheet__actions">
    <button type="button" class="supplier-offers-primary" data-action="${action}">${yes}</button>
    <button type="button" class="supplier-offers-secondary" data-action="${back}">${no}</button>
  </div>`;
  function body(p) {
    if (!p) return `${partSearch.field('supplier-offer-search',query,ico('search',17))}
      <label class="supplier-offers-create-field"><select name="productId" aria-label="اختر القطعة">${options(eligible(query))}</select></label>
      <button type="button" class="supplier-offers-secondary" data-action="new-part">إضافة قطعة جديدة</button>
      <p class="price-help">انشر القطعة بسعرها الأساسي أولًا، ثم أكمل إعداد ${titles[editorKind]} لها هنا.</p>`;
    const head = `<div class="supplier-offer-identity">${identity(p)}
      <div class="price-stats">حدّ الطلب ${minimum(p)} · ${acknowledge ? 'السعر الأساسي بعد التعديل '+bill(candidate(p,editorKind).values.basePrice) : 'السعر الحالي '+bill(p.basePrice)}</div>
    </div>`;
    if (discard) return head+'<p class="price-help">لديك تغييرات لم تحفظها. هل تريد تجاهلها؟</p>'+confirmActions('keep','متابعة التعديل','discard','تجاهل');
    if (acknowledge) {
      const {values} = candidate(p,editorKind);
      return head+`<p class="price-help">سيدفع التاجر أقل عند شراء كمية أكبر. راجع الفرق قبل التأكيد.</p>
        ${pricing.drops(values).map(d=>`<div class="price-drop"><div>عند ${d.min-1} <b>${bill(d.before)}</b></div>
          <div>عند ${d.min} <b>${bill(d.after)}</b></div><div>أقل بمقدار <b>${bill(d.difference)}</b></div></div>`).join('')}
        ${confirmActions('confirm-drop','تأكيد وحفظ','back-drop','مراجعة')}`;
    }
    return head+`<button type="button" class="price-switch" data-action="choose-another">تغيير القطعة</button>`+tabs(editorKind,true)+fields(p,editorKind);
  }
  const editor = () => {
    if (!editorKind || confirmKind) return '';
    const title = discard ? 'مغادرة التعديل' : acknowledge ? 'انخفاض الإجمالي' : selectedProduct() ? 'أسعار القطعة وعروضها' : 'اختر قطعة منشورة';
    return `<div class="supplier-offers-sheet-backdrop" data-action="close-editor"></div>
      <section class="supplier-offers-sheet${draft?.rows.length>4 ? ' price-long':''}" role="dialog" aria-modal="true" aria-labelledby="offer-editor-title">
        <div class="supplier-offers-sheet__handle"></div>
        <header><h2 id="offer-editor-title">${title}</h2><button type="button" data-action="close-editor" aria-label="إغلاق">×</button></header>
        <form novalidate id="${editorKind}-form">${body(selectedProduct())}</form>
      </section>`;
  };
  const clearError = form => {
    form.querySelector('#supplier-offer-error')?.remove();
    const previous = form.querySelector('[aria-invalid]');
    previous?.removeAttribute('aria-invalid');
    previous?.removeAttribute('aria-describedby');
  };
  const reject = (form, message, field) => {
    clearError(form);
    const alert = document.createElement('div');
    alert.className = 'supplier-offers-error';
    alert.id = 'supplier-offer-error';
    alert.role = 'alert';
    alert.tabIndex = -1;
    alert.textContent = message;
    const target = field?.closest('.price-row,.campaign-fields') || field?.closest('label') || form.querySelector('.supplier-offers-sheet__actions, .supplier-offers-confirm__actions');
    target.before(alert);
    field?.setAttribute('aria-invalid','true');
    field?.setAttribute('aria-describedby',alert.id);
    (field || alert).focus({preventScroll:true});
    alert.scrollIntoView({block:'center'});
  };
  const save = (product, kind, changes, container) => {
    try {
      if (!navigator.onLine) throw Error('أنت دون اتصال. أعد المحاولة بعد عودة الشبكة.');
      const updated = window.supplierListings.saveOffer({...product, ...changes},kind);
      products = products.map(row => row.listingKey === updated.listingKey ? updated : row);
      return true;
    } catch (failure) {
      reject(container, failure.message);
      return false;
    }
  };

  const confirmDialog = () => {
    const p = products.find(row=>row.id===Number(confirmId));
    if (!p || !confirmKind) return '';
    return `<div class="supplier-offers-confirm-backdrop" data-action="close-confirm"></div>
      <section class="supplier-offers-confirm" role="dialog" aria-modal="true" aria-labelledby="stop-offer-title">
        <button type="button" aria-label="إغلاق" data-action="close-confirm" class="supplier-offers-confirm__icon">${ico('close',22)}</button>
        <h2 id="stop-offer-title">إيقاف ${titles[confirmKind]}؟</h2>
        <div class="supplier-offer-identity">${identity(p)}</div>
        <p>يتوقف هذا العرض وتبقى أسعار الكمية الأساسية محفوظة.${draft?.dirty ? ' ستُهمل تعديلاتك غير المحفوظة.':''}</p>
        ${confirmKind==='bonus'?'<p class="campaign-note">إيقاف البونص لا يوقف إعلانًا معتمدًا. أوقفه من تبويب البانرات إذا أعلنت عن هذا البونص.</p>':''}
        <div class="supplier-offers-confirm__actions">
          <button type="button" class="supplier-offers-danger" data-action="confirm-cancel">إيقاف العرض</button>
          <button type="button" class="supplier-offers-secondary" data-action="close-confirm">تراجع</button>
        </div>
      </section>`;
  };
  const campaigns = window.supplierBanners;
  let bannerDialog = null;
  const bannerText = row => `اشترِ <bdi>${row.buy}</bdi> واحصل على <bdi>${row.get}</bdi> مجانًا`;
  const hasPublished = row => products.some(p=>row.parts.includes(p.id) && p.status==='published');
  const bannerCard = row => {
    const current = campaigns.active(row);
    const status = row.stopped?'متوقف':row.status==='rejected'?'مرفوض':row.end<pricing.today()?'منتهٍ':
      row.image!==campaigns.image?'بلا صورة · غير منشور':row.status==='pending'?'بانتظار مراجعة الإدارة':
      current?(hasPublished(row)?'معتمد · سارٍ':'معتمد · الأصناف مخفية'):'غير منشور';
    const items = row.parts.map(id=>{
      const p=products.find(p=>p.id===id);
      if (!p) return '<li>صنف غير متاح</li>';
      const hidden = p.status!=='published';
      const mismatch = pricing.quote(p,row.buy).free!==row.get;
      return `<li><b>${esc(p.name)}</b> <bdi dir="ltr">${esc(p.oem || p.sellerCode || p.variant)}</bdi>
        ${hidden?'<strong>مخفي عن التجّار</strong>':current && mismatch?'<strong>البونص الحالي لا يطابق الإعلان</strong>':''}</li>`;
    });
    return `<article class="campaign-card" tabindex="-1" data-banner="${row.id}">
      <header><span>${ico('tag',17)} بانر كمية</span><b>${status}</b></header>
      <h3>${bannerText(row)}</h3>
      ${row.status==='rejected'?'<p>سبب الرفض · '+esc(row.reason)+'</p>':''}
      <div>من <bdi>${row.start}</bdi> إلى <bdi>${row.end}</bdi></div>
      <ul>${items.join('')}</ul>
      ${current?`<button type="button" class="supplier-offers-secondary" data-action="stop-banner" data-id="${row.id}">إيقاف البانر</button>`:''}
    </article>`;
  };
  const bannerList = rows => rows.length ? rows.map(bannerCard).join('') :
    `<section class="supplier-offers-empty campaign-empty"><span>${ico('tag',30)}</span>
      <h2>لا توجد بانرات بعد</h2><p>اختر أصنافًا منشورة وحدّد الكميات ومدة الإعلان. لا تتغيّر الأسعار أو الهدايا في السلة.</p></section>`;
  const bannerEditor = () => {
    if (!bannerDialog) return '';
    const row=bannerDialog.row;
    if (row) return `<div class="supplier-offers-confirm-backdrop" data-action="close-banner"></div>
      <section class="supplier-offers-confirm campaign-stop" role="dialog" aria-modal="true" aria-labelledby="banner-stop-title">
        <h2 id="banner-stop-title">إيقاف البانر؟</h2>
        <div class="supplier-offer-identity">${bannerText(row)}<br>حتى <bdi>${row.end}</bdi></div>
        <p>سيختفي الإعلان عن التجّار. تبقى عروض الأصناف والطلبات المؤكدة كما هي.</p>
        <div class="supplier-offers-confirm__actions">
          <button type="button" class="supplier-offers-secondary" data-action="close-banner">تراجع</button>
          <button type="button" class="supplier-offers-danger" data-action="confirm-stop-banner">إيقاف البانر</button>
        </div></section>`;
    return `<div class="supplier-offers-sheet-backdrop" data-action="close-banner"></div>
      <section class="supplier-offers-sheet" role="dialog" aria-modal="true" aria-labelledby="banner-title">
        <header><h2 id="banner-title">بانر كمية جديد</h2><button type="button" data-action="close-banner" aria-label="إغلاق">×</button></header>
        <form novalidate id="banner-form">
          <p>يظهر الإعلان للتجّار المؤهلين بعد اعتماد الإدارة. اضبط البونص لكل صنف من تبويب البونص.</p>
          <img src="${image(campaigns.image)}" alt="صورة البانر" style="width:100%;height:88px;object-fit:cover;border-radius:12px">
          <div class="campaign-fields">
            <label class="price-field">الكمية المطلوبة<input inputmode="numeric" name="buy" placeholder="10" dir="ltr"></label>
            <label class="price-field">الكمية المجانية<input inputmode="numeric" name="get" placeholder="2" dir="ltr"></label>
          </div>
          <label class="price-field">من اليوم حتى نهاية يوم<input name="end" type="date" min="${pricing.today()}" dir="ltr"></label>
          <label class="price-field">الأصناف المنشورة<input type="search" name="find" dir="auto" placeholder="ابحث باسم القطعة أو رقمها"></label>
          <div class="campaign-picker" role="group" aria-label="اختيار الأصناف">
            ${eligible('').map(p=>`<button type="button" data-action="pick-banner" data-id="${p.id}" aria-pressed="false">
              <span><b>${esc(p.name)}</b> <bdi dir="ltr">${esc(p.oem || p.sellerCode || p.variant)}</bdi><small>${fitText(p)}</small></span>
              ${ico('check',20)}</button>`).join('')}
            <p hidden>لا توجد أصناف مطابقة.</p>
          </div>
          <div role="status" class="campaign-message">اختر صنفًا واحدًا أو أكثر.</div>
          <div class="supplier-offers-sheet__actions">
            <button type="submit" class="supplier-offers-primary">إرسال للمراجعة</button>
            <button type="button" class="supplier-offers-secondary" data-action="close-banner">إلغاء</button>
          </div>
        </form></section>`;
  };
  function campaignData(form) {
    const parts=[...form.querySelectorAll('[aria-pressed=true]')].map(b=>Number(b.dataset.id));
    return {parts,buy:pricing.count(form.elements.buy.value),get:pricing.count(form.elements.get.value),end:form.elements.end.value};
  }
  function campaignPreview(form) {
    const {parts,buy,get}=campaignData(form);
    const mismatch=products.some(p=>parts.includes(p.id) && pricing.quote(p,buy).free!==get);
    form.querySelector('.campaign-message').innerHTML=`الأصناف المختارة: ${parts.length}`+
      (buy && get?`<br><b>${bannerText({buy,get})}</b>`:'')+
      (buy && get && mismatch?'<strong>البونص الفعلي لا يطابق الإعلان لكل الأصناف. نشر البانر لن يمنح الهدية.</strong>':'');
  }
  function submitBanner(form) {
    const row=campaignData(form);
    if (!row.buy || !row.get || !Number.isSafeInteger(row.buy+row.get))
      return reject(form,'أدخل كميات صحيحة موجبة.',form.elements[!row.buy?'buy':'get']);
    if (!pricing.validDate(row.end) || row.end<pricing.today())
      return reject(form,'اختر اليوم أو يومًا لاحقًا.',form.elements.end);
    if (!row.parts.length) return reject(form,'اختر صنفًا منشورًا على الأقل.',form.elements.find);
    let id;
    try { id=campaigns.submit(row); }
    catch (error) { return reject(form,error.message); }
    bannerDialog=null;
    say('أُرسل البانر لمراجعة الإدارة. لن يظهر قبل الاعتماد.');
    refocus(`[data-banner="${id}"]`);
  }
  const offerHero = list => activeTab==='banners'?`<section class="supplier-offers-hero">
    <div><h1>بانرات <em>الكمية</em></h1><p>إيقاف البونص لا يُخفي الإعلان. أوقف البانر بنفسك أو اتركه حتى نهاية مدته.</p></div>
    <span class="supplier-offers-hero__mark">${ico('tag',24)}<b>${list.filter(row=>campaigns.active(row) && hasPublished(row)).length}</b><small>بانرات سارية</small></span>
  </section>`:`<section class="supplier-offers-hero">
    <div><h1>الأسعار <em>والعروض</em></h1><p>حدّد أسعار الكمية، وأضف خصمًا أو بونصًا للقطعة إذا أردت.</p></div>
    <span class="supplier-offers-hero__mark">${ico(activeTab==='bonus'?'gift':'tag',24)}<b>${list.length}</b><small>${activeTab==='tiers'?'قطع منشورة':'عروض سارية'}</small></span>
  </section>`;
  const empty = () => `<section class="supplier-offers-empty"><span>${ico('tag',30)}</span>
    <h2>${activeTab==='tiers'?'لا توجد قطع منشورة':'لا توجد عروض سارية هنا'}</h2>
    <p>${eligible('').length?'اختر قطعة من كتالوجك لبدء عرض.':'انشر قطعة من الكتالوج أولًا.'}</p>
    <button class="supplier-offers-secondary" type="button" data-action="new-part">إضافة قطعة جديدة ${ico('plus',15)}</button>
  </section>`;

  function render() {
    campaigns.showReview();
    const top = app.querySelector('.supplier-offers-scroll')?.scrollTop || 0;
    const frame = (content, overlay = '') => `<div class="supplier-offers-shell"><div class="supplier-offers-scroll">${content}</div>${dock()}${overlay}</div>`;
    if (['error','offline','permission','unauthorized','loading'].includes(state)) {
      const screen=state==='loading' ? '<main class="supplier-offers-main"><div class="supplier-offers-loading" aria-busy="true"><i></i><i></i></div></main>' : runtime(state);
      app.innerHTML=frame(`<div class="supplier-offers-top">${header()}</div>${screen}`);
      return;
    }
    const banners = activeTab==='banners';
    let list, problem='';
    if (banners) {
      products=window.supplierListings.offers();
      try { list=campaigns.own(); }
      catch (error) { problem=error.message; list=[]; }
      if (!bannerDialog) campaigns.showReview(list);
    } else list=state==='empty' ? [] : products.filter(p=>active(p,activeTab));
    const main = `<main class="supplier-offers-main">
      ${toast ? `<div class="supplier-offers-feedback" role="status">${ico('check',16)}${esc(toast)}</div>` : ''}
      ${window.supplierListings.notice() ? `<div class="supplier-offers-error" role="alert">${esc(window.supplierListings.notice())}</div>` : ''}
      <section class="supplier-offers-toolbar"><div class="supplier-offers-toolbar__head">
        <h2>${banners?'إعلاناتي':activeTab==='tiers'?'أسعار الكمية':activeTab==='pricing'?'خصم بنسبة':'شرائح البونص'}</h2>
        <button type="button" class="supplier-offers-create" data-action="create" ${problem?'disabled':''}>${ico(activeTab==='tiers'?'search':'plus',16)}${banners?'بانر جديد':activeTab==='tiers'?'اختر قطعة':'عرض جديد'}</button>
      </div>${tabs(activeTab)}</section>
      <section class="supplier-offers-list" aria-live="polite" aria-label="${banners?'بانرات الكمية':'قطع الكتالوج'}">
        ${problem?`<p role="alert">${esc(problem)}</p>`:banners?bannerList(list):list.length?list.map(productCard).join(''):empty()}
      </section>
    </main>`;
    app.innerHTML=frame(`<div class="supplier-offers-top">${header()}${offerHero(list)}</div>${main}`,banners?bannerEditor():editor()+confirmDialog());
    app.querySelector('.supplier-offers-scroll').scrollTop=top;
    if (editorKind || confirmKind || bannerDialog) {
      app.querySelector('.supplier-offers-scroll').inert = true;
      app.querySelector('.supplier-dock').inert = true;
      app.querySelector('[role=dialog] button').focus({preventScroll:true});
    }
  }
  const refocus = selector => {
    const el=app.querySelector(selector);
    el?.focus({preventScroll:true});
    el?.scrollIntoView({block:'nearest'});
  };
  function submit(confirmed) {
    const form=app.querySelector('form');
    const p=selectedProduct();
    const kind=editorKind;
    if (!p || !draft || discard || confirmKind || blocked(p,kind) || confirmed!==acknowledge) return;
    const {values,message,field}=candidate(p,kind);
    if (message) return reject(form,message,form.elements[field]);
    const problem=pricing.validate(values);
    if (problem) return reject(form,problem);
    if (!confirmed && (kind==='tiers' || (kind==='pricing' && !p.pricingActive)) && pricing.drops(values).length) {
      acknowledge=true;
      return render();
    }
    if (!save(p,kind,{...values,confirmedDrop:confirmed},form)) return;
    activeTab=kind;
    state='default';
    start(null,null);
    say(`حُفظت تغييرات ${titles[kind]} على ${p.name}.`);
    const card=app.querySelector(`[data-product-id="${p.id}"]`);
    if (card) {
      clearTimeout(timer);
      card.classList.add('price-saved');
      card.prepend(app.querySelector('.supplier-offers-feedback'));
      card.scrollIntoView({block:'center'});
      card.querySelector('[data-action=edit]')?.focus({preventScroll:true});
    }
  }
  const updatePreview = () => {
    const box=app.querySelector('[data-preview]');
    if (box) box.innerHTML=preview(selectedProduct(),editorKind);
  };
  function chooseProduct(select) {
    if (!select.value) return;
    const product=eligible(query).find(p=>String(p.id)===select.value);
    if (product) change(editorKind,product.id);
  }
  app.addEventListener('input', event=>{
    const input=event.target;
    if (!input.form) return;
    clearError(input.form);
    if (input.form.id==='banner-form') {
      if (input.name==='find') {
        const ids=eligible(input.value).map(p=>p.id);
        input.form.querySelectorAll('[data-action=pick-banner]').forEach(button=>button.hidden=!ids.includes(Number(button.dataset.id)));
        input.form.querySelector('.campaign-picker p').hidden=ids.length>0;
      }
      return campaignPreview(input.form);
    }
    if (input.matches('[data-part-search]')) {
      query=input.value;
      input.form.elements.productId.innerHTML=options(eligible(query));
      return;
    }
    if (!draft || input.readOnly) return;
    const match=input.name.match(/^(qty|price|buy|get)(\d+)$/);
    if (match) draft.rows[Number(match[2])][['qty','buy'].includes(match[1])?0:1]=input.value;
    else if (['paid','discount','expiry'].includes(input.name)) draft[input.name]=input.value;
    else return;
    if (input.name!=='paid') draft.dirty=true;
    updatePreview();
  });
  app.addEventListener('change',event=>{if(event.target.name==='productId') chooseProduct(event.target);});
  app.addEventListener('keydown', event=>{
    if (event.key==='Escape') app.querySelector('[role=dialog] [data-action=close-editor],[role=dialog] [data-action=close-confirm],[role=dialog] [data-action=close-banner]')?.click();
    if (event.key==='Enter' && event.target.name==='find') {
      event.preventDefault();
      app.querySelector('[data-action=pick-banner]:not([hidden])')?.focus();
      return;
    }
    if (event.key!=='Enter' || !event.target.matches('[data-part-search]')) return;
    event.preventDefault();
    const select=event.target.form.elements.productId;
    if (select.options.length===2) { select.selectedIndex=1; chooseProduct(select); }
    else select.focus();
  });
  app.addEventListener('submit',event=>{
    event.preventDefault();
    if (event.target.id==='banner-form') return submitBanner(event.target);
    submit(false);
  });
  const catalog = () => {
    const url=new URL('../SUP-03-supplier-catalog/index.html',location.href);
    url.searchParams.set('from','supplier-offers');
    if (params.get('scenario')==='active') url.searchParams.set('scenario','active');
    if (params.get('embedded')==='1') url.searchParams.set('embedded','1');
    if (params.has('listing') && products.some(p=>String(p.id)===params.get('listing'))) url.searchParams.set('saved',params.get('listing'));
    route(url.href);
  };
  app.addEventListener('click',event=>{
    const button=event.target.closest('[data-action]');
    if (!button || button.disabled) return;
    const {action,kind,id,index,value}=button.dataset;
    toast='';
    switch (action) {
      case 'tab':
        activeTab=kindOf(kind);
        if (!params.has('listing')) {
          const address=new URL(location.href);
          address.searchParams.set('tab',activeTab);
          history.replaceState(history.state,'',address);
        }
        render();
        return refocus(`[data-action=tab][data-kind=${activeTab}]`);
      case 'new-part': {
        const query=new URLSearchParams({mode:'add',from:'supplier-offers',tab:editorKind || activeTab});
        if (params.get('scenario')==='active') query.set('scenario','active');
        return route('../SUP-03-supplier-catalog/edit.html?'+query);
      }
      case 'create':
        if (activeTab!=='banners') return change(activeTab,null);
        if (!eligible('').length) return say('انشر صنفًا في الكتالوج أولًا.');
        bannerDialog={};
        return render();
      case 'pick-banner':
        clearError(button.form);
        button.setAttribute('aria-pressed',String(button.getAttribute('aria-pressed')!=='true'));
        return campaignPreview(button.form);
      case 'stop-banner': {
        let row;
        try { row=campaigns.own().find(r=>r.id===id && campaigns.active(r)); }
        catch { return render(); }
        if (!row) return render();
        bannerDialog={row};
        return render();
      }
      case 'close-banner': {
        const row=bannerDialog.row;
        bannerDialog=null;
        render();
        return refocus(row?`[data-action=stop-banner][data-id="${row.id}"]`:'[data-action=create]');
      }
      case 'confirm-stop-banner': {
        const {id}=bannerDialog.row;
        try { campaigns.stop(id); }
        catch (error) { return reject(button.closest('[role=dialog]'),error.message); }
        bannerDialog=null;
        say('أوقفت البانر. بقيت عروض الأصناف كما هي.');
        return refocus(`[data-banner="${id}"]`);
      }
      case 'edit': return change(kindOf(kind),Number(id));
      case 'choose-another': return change(editorKind,null);
      case 'create-kind':
        if (editorKind!==kind) change(kindOf(kind),selectedId);
        return;
      case 'duration':
        if (draft.dated===(value==='dated')) return;
        draft.dated=value==='dated';
        draft.dirty=true;
        render();
        return refocus(draft.dated?'[name=expiry]':'[data-value=never]');
      case 'add-row':
      case 'remove-row': {
        const gift=editorKind==='bonus';
        if (gift && selectedProduct().bonusActive) return;
        if (action==='add-row' && draft.rows.length<20) draft.rows.push(['','']);
        else if (action==='remove-row' && draft.rows.length>1 && (Number(index)>0 || gift)) draft.rows.splice(Number(index),1);
        else return;
        draft.dirty=true;
        const i=action==='add-row' ? draft.rows.length-1 : Math.min(Number(index),draft.rows.length-1);
        render();
        return refocus(`[name=${gift?'buy':i===0?'price':'qty'}${i}]`);
      }
      case 'back-drop':
      case 'keep':
        discard=null; acknowledge=false; render();return;
      case 'confirm-drop': return submit(true);
      case 'discard': start(discard.kind,discard.id);render();return;
      case 'close-editor': {
        if (acknowledge || discard) { acknowledge=false; discard=null;return render(); }
        const last=selectedId;
        change(null,null);
        if (!discard) refocus(last ? `[data-action=edit][data-id="${last}"]` : '[data-action=create]');
        return;
      }
      case 'cancel-offer': confirmKind=kind;confirmId=id;return render();
      case 'close-confirm': confirmKind=confirmId=null;return render();
      case 'confirm-cancel': {
        const product=products.find(p=>p.id===Number(confirmId));
        const old=confirmKind;
        if (!product || !live(product,old)) return;
        const changes=old==='bonus' ? {bonus:[]} : {discount:0,legacyPricing:false};
        if (!save(product,old,changes,button.closest('[role=dialog]'))) return;
        confirmKind=confirmId=null;
        if (editorKind) start(editorKind,product.id);
        say(`أوقفت ${titles[old]} على ${product.name}.`);
        if (!editorKind) app.querySelector('.supplier-offers-feedback')?.scrollIntoView({block:'center'});
        return;
      }
      case 'catalog': return catalog();
      case 'back': if(params.has('listing')) return catalog();
      case 'home': return route('../SUP-02-supplier-space/index.html?from=supplier-offers');
      case 'orders': return route(`../SUP-04-supplier-orders/index.html?${new URLSearchParams([...params].filter(([key])=>['persona','role','mode','supplier','scenario','account','embedded','as','audience'].includes(key) || key==='state' && ['guest','permission','unauthorized','denied','locked','suspended','pending','offline'].includes(params.get(key))))}&from=supplier-offers`);
      case 'account': return route('../SH-05-account/index.html?state=logged&from=supplier-offers');
      case 'retry':
        if (state==='permission' || state==='unauthorized' || !navigator.onLine) return;
        state='default'; products=window.supplierListings.offers(); return render();
    }
  });
  const refreshBanners=()=>{ if (activeTab==='banners' && !bannerDialog) render(); };
  window.addEventListener('supplier-banners-changed',refreshBanners);
  window.addEventListener('pageshow',event=>{if(event.persisted)refreshBanners();});
  if (activeTab!=='banners' && state==='default' && params.has('listing')) {
    const p=products.find(row=>String(row.id)===params.get('listing') && row.status==='published');
    if (p && params.getAll('listing').length===1) start(activeTab,p.id);
    else toast='القطعة غير متاحة للعروض. اختر قطعة منشورة من الكتالوج.';
  }
  if (toast) say(toast); else render();
})();
