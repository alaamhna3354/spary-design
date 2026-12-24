'use strict';

// SUP-04 — supplier order queue. The supplier can decide on a trader's order,
// then move the accepted order through the delivery hand-off without exposing
// supplier data to the customer surface.
(() => {
  const app = document.querySelector('#supplier-orders-app');
  if (!app) return;

  const params = new URLSearchParams(location.search);
  const supportedStates = ['loading', 'empty', 'error', 'offline', 'permission', 'accepted', 'delivering', 'delivered', 'completed', 'declined', 'expired'];
  const requestedState = params.get('state');
  let state = supportedStates.includes(requestedState) || requestedState === 'unauthorized' ? (requestedState === 'unauthorized' ? 'permission' : requestedState) : 'default';
  const isCustomerView = ['customer', 'shopper'].includes(params.get('as') || params.get('audience'));
  const SUPPLIER_RESPONSE_WINDOW_MINUTES = 60;
  let filter = ['all', 'pending', 'active', 'closed'].includes(params.get('filter')) ? params.get('filter') : 'all';
  let categoryFilter = params.get('category') || 'all';
  let dateFrom = params.get('fromDate') || '';
  let dateTo = params.get('toDate') || '';
  let selectedId = null;
  let detailTriggerId = null;
  const iconPaths = {
    arrowRight: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    bell: '<path d="M6 16v-5a6 6 0 0 1 12 0v5l1.5 2h-15zM10 20.5a2 2 0 0 0 4 0"/>',
    box: '<path d="m4 8.5 8-4.5 8 4.5v8L12 21l-8-4.5v-8Z"/><path d="m4.5 8.7 7.5 4.3 7.5-4.3M12 13v8"/>',
    clipboard: '<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4.5V3h6v1.5M9 10h6M9 14h6M9 18h4"/>',
    tag: '<path d="M20 13.5 13.5 20 4 10.5V4h6.5L20 13.5Z"/><circle cx="8" cy="8" r="1"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    check: '<path d="m5 12 4.2 4.2L19 6.5"/>',
    x: '<path d="m6 6 12 12M18 6 6 18"/>',
    alert: '<path d="M12 4 21 20H3L12 4Z"/><path d="M12 9v4M12 17h.01"/>',
    wifi: '<path d="M3 8a14 14 0 0 1 18 0M6 12a9.5 9.5 0 0 1 12 0M9.5 16a5 5 0 0 1 5 0M12 20h.01"/><path d="M4 4 20 20"/>',
    shield: '<path d="M12 3 20 6v5c0 5-3.2 8.3-8 10-4.8-1.7-8-5-8-10V6l8-3Z"/><path d="m8.5 12 2.2 2.2 4.8-4.8"/>',
    store: '<path d="M4 10v10h16V10M3 5h18l-1 5H4L3 5ZM9 20v-6h6v6"/><path d="M4 10c0 1.3 1 2 2.2 2 1.2 0 2.1-.7 2.4-1.6.4.9 1.3 1.6 2.5 1.6s2.1-.7 2.5-1.6c.3.9 1.2 1.6 2.4 1.6 1.2 0 2.2-.7 2.2-2"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/>',
    truck: '<path d="M3 6h11v10H3zM14 10h4l3 3v3h-7z"/><circle cx="7" cy="18" r="2"/><circle cx="18" cy="18" r="2"/>',
    chevron: '<path d="m15 5-7 7 7 7"/>',
    plus: '<path d="M12 5v14M5 12h14"/>'
  };
  const ico = (name, size = 20, className = '') => `<svg class="supplier-orders-icon ${className}" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${iconPaths[name] || ''}</svg>`;
  const esc = value => String(value ?? '').replace(/[&<>"']/g, character => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[character]));

  const sourceOrders = [
    { ...window.supplyOrders.exampleItem, when: 'منذ 8 دقائق', date: '2026-12-12', category: 'فرامل', status: 'pending', remaining: '52:00' },
    { id: '2045', merchant: 'كراج أبو سامر', area: 'الزرقاء', when: 'منذ ساعتين', date: '2026-12-10', category: 'تعليق', item: 'مساعدات أمامية', fit: 'Kia Sportage 2016–2019', qty: '8 قطع · صنفان', total: 392, image: '../../assets/offer-shock.webp', status: 'accepted', remaining: '' },
    { id: '2039', merchant: 'مركز المحرّك', area: 'إربد', when: 'أمس', date: '2026-12-08', category: 'فرامل', item: 'أقراص فرامل أمامية', fit: 'Toyota Corolla 2015–2018', qty: '12 قطعة · 3 أصناف', total: 318, illustration: 'sup-9', status: 'delivered', remaining: '' },
    { id: '2031', merchant: 'مركز السرعة', area: 'عمّان', when: 'قبل 4 أيام', date: '2026-12-05', category: 'زيوت وفلاتر', item: 'فلتر زيت المحرك', fit: 'Kia Rio 2013–2017', qty: '30 قطعة · 4 أصناف', total: 240, illustration: 'oil-filter', status: 'delivered', remaining: '' }
  ];
  const api = window.supplyOrders;
  const eligible = () => !isCustomerView && state !== 'permission' && api?.supplierEligible();
  const readOnly = () => state === 'offline' || !navigator.onLine;
  const money = amount => `<bdi dir="ltr">${Number(amount).toFixed(3)}</bdi> د.أ`;
  const dateFor = iso => new Date(iso).toLocaleDateString('sv-SE');
  const timeFor = iso => new Date(iso).toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit'});
  const labels = {brakes:'فرامل',oils:'زيوت وفلاتر',engine:'المحرك والتبريد',lighting:'إنارة',electrical:'كهرباء',accessories:'إكسسوارات',suspension:'تعليق'};
  const samples = sourceOrders.map(row=>({...row,token:'sample-'+row.id,sample:true,categories:[row.category]}));
  if (['accepted','delivering','delivered','completed','declined','expired'].includes(state)) samples[0].status=state;
  let orders=[],categories=[],failed=false;
  let step='', reason='', counts=[], error='', openFilters=false;
  function clearForm() { step='';reason='';counts=[];error=''; }
  function refresh() {
    orders=[];failed=false;
    if(!eligible() || ['loading','empty','error'].includes(state)) { selectedId=null;clearForm();return; }
    try {
      const format=row=>({...row,merchant:row.buyerName,
        when:timeFor(row.createdAt),date:dateFor(row.createdAt),
        categories:row.lines.map(l=>labels[l.category] || l.category).filter(Boolean)});
      const live=api.supplierList().map(format);
      if(params.get('from')==='notification'){
        orders=live.filter(o=>params.getAll('ref').length===1 && params.getAll('order').length===1 &&
          o.token===params.get('ref') && String(o.id)===params.get('order'));
      } else if (state==='default' && (requestedState==='example' || !live.length)) {
        orders=[format(api.example()),...samples.slice(1)];
      } else orders=live.length && ['default','offline'].includes(state)?live:samples;
      categories=[...new Set(orders.flatMap(o=>o.categories))];
      if (!categories.includes(categoryFilter)) categoryFilter='all';
    } catch { failed=true; }
    if(selectedId && !selectedOrder()){selectedId=null;clearForm();}
    if(step && selectedOrder()?.status!=='pending')clearForm();
  }
  const statusMeta = {
    proposed:{icon:'clock',label:'بانتظار التاجر',tone:'pending'},
    cancelled:{icon:'x',label:'ملغى',tone:'declined'},
    completed:{icon:'check',label:'اكتمل البيع',tone:'delivered'},
    pending: { icon: 'clock', label: 'بانتظار ردّك', tone: 'pending' },
    accepted: { icon: 'check', label: 'مؤكّد', tone: 'accepted' },
    delivering: { icon: 'truck', label: 'مع شركة التوصيل', tone: 'delivering' },
    delivered: { icon: 'check', label: 'استلم التاجر', tone: 'delivered' },
    declined: { icon: 'x', label: 'اعتذرت عن الطلب', tone: 'declined' },
    expired: { icon: 'clock', label: 'انتهت المهلة', tone: 'expired' }
  };
  const statusFor = order => statusMeta[order.status] || { icon: 'alert', label: 'حالة غير متاحة', tone: 'neutral' };
  const pending = list => list.filter(order => order.status === 'pending');
  const active = list => list.filter(order => ['proposed', 'accepted', 'delivering','delivered'].includes(order.status));
  const closed = list => list.filter(order => ['completed', 'declined', 'expired','cancelled'].includes(order.status));
  const allOrders = () => state === 'empty' ? [] : orders;
  const invalidDateRange = () => Boolean(dateFrom && dateTo && dateFrom > dateTo);
  const advancedFiltersActive = () => categoryFilter !== 'all' || Boolean(dateFrom || dateTo);
  const matchesAdvancedFilters = order => {
    if (categoryFilter !== 'all' && !order.categories.includes(categoryFilter)) return false;
    if (dateFrom && order.date < dateFrom) return false;
    if (dateTo && order.date > dateTo) return false;
    return true;
  };
  const scopedOrders = () => invalidDateRange() ? [] : allOrders().filter(matchesAdvancedFilters);
  const visibleOrders = () => {
    const list = scopedOrders();
    if (filter === 'pending') return pending(list);
    if (filter === 'active') return active(list);
    if (filter === 'closed') return closed(list);
    return list;
  };
  const selectedOrder = () => orders.find(order => order.token === selectedId);

  const header = () => `<header class="supplier-orders-topbar supplier-surface-header">
    <button type="button" class="supplier-orders-back supplier-surface-header__back" data-action="back" aria-label="العودة إلى مساحة المورد">${ico('arrowRight', 21)}</button>
    <div class="supplier-surface-header__brand" aria-label="Spary">${typeof LOCKUP === 'string' ? LOCKUP : '<span class="supplier-surface-header__brand--word">Spary</span>'}</div>
    <div class="supplier-surface-header__actions">${SparyBell.button('supplier',ico('bell', 19),'surface-top-action surface-top-action--accent surface-top-action--notification')}</div>
  </header>`;

  const hero = list => {
    const count = pending(list).length;
    return `<section class="supplier-orders-hero" aria-labelledby="supplier-orders-hero-title"><span class="supplier-orders-hero__watermark" aria-hidden="true">${ico('clipboard', 166)}</span><div><h2 id="supplier-orders-hero-title">قرارك السريع، <em>يبني الثقة.</em></h2><p>راجع طلب التاجر، اقبل الطلب أو اقترح المتاح أو اعتذر خلال ${SUPPLIER_RESPONSE_WINDOW_MINUTES} دقيقة عمل.</p><span class="supplier-orders-hero__note">${ico(count ? 'clock' : 'check', 16)}${count ? `${count} بانتظار ردّك · ابدأ بالأقرب لانتهاء المهلة` : 'الطابور هادئ · سننبهك عند وصول طلب جديد'}</span></div></section>`;
  };

  const summary = list => {
    const completed = list.filter(order => order.status === 'completed');
    const totalSales = completed.reduce((sum, order) => sum + Number(order.total || 0), 0);
    return `<div class="supplier-orders-summary" aria-label="ملخص طلبات التجار"><span><b>${pending(list).length}</b><small>بانتظار ردّك</small></span><i aria-hidden="true"></i><span><b>${active(list).length}</b><small>قيد التوريد</small></span><i aria-hidden="true"></i><span><b>${closed(list).length}</b><small>أُغلقت</small></span><i aria-hidden="true"></i><span class="supplier-orders-summary__sales"><b dir="ltr">${totalSales.toFixed(3)} <i>د.أ</i></b><small>المبيعات</small></span></div>`;
  };

  const filters = list => `<nav class="supplier-orders-filters" aria-label="فلترة طلبات التجار" role="tablist">${[
    ['all', 'كل الطلبات', list.length],
    ['pending', 'بانتظار ردّي', pending(list).length],
    ['active', 'قيد التوريد', active(list).length],
    ['closed', 'مغلقة', closed(list).length]
  ].map(([value, label, count]) => `<button type="button" role="tab" aria-selected="${filter === value}" data-action="filter" data-value="${value}">${label}<small>${count}</small></button>`).join('')}</nav>`;

  const advancedFilters = () => `<section class="supplier-orders-filter-panel" aria-labelledby="supplier-orders-filter-title"><div class="supplier-orders-filter-head"><div><span>${ico('clock', 14)}تضييق السجل</span><h2 id="supplier-orders-filter-title">فلاتر التوريد</h2></div>${advancedFiltersActive() ? '<button type="button" class="supplier-orders-filter-clear" data-action="clear-advanced-filters">مسح الكل</button>' : ''}</div><div class="supplier-orders-filter-fields"><label class="supplier-orders-filter-field"><span>من تاريخ</span><input type="date" data-filter-field="from" value="${esc(dateFrom)}"${dateTo ? ` max="${esc(dateTo)}"` : ''} aria-label="طلبات من تاريخ"></label><label class="supplier-orders-filter-field"><span>إلى تاريخ</span><input type="date" data-filter-field="to" value="${esc(dateTo)}"${dateFrom ? ` min="${esc(dateFrom)}"` : ''} aria-label="طلبات إلى تاريخ"></label><label class="supplier-orders-filter-field supplier-orders-filter-field--category"><span>الفئات</span><select data-filter-field="category" aria-label="فئات الطلبات"><option value="all">كل الفئات</option>${categories.map(category => `<option value="${esc(category)}"${categoryFilter === category ? ' selected' : ''}>${esc(category)}</option>`).join('')}</select></label></div>${invalidDateRange() ? `<p class="supplier-orders-filter-error" role="alert">تاريخ البداية يجب أن يسبق تاريخ النهاية.</p>` : `<p class="supplier-orders-filter-hint">اختَر فترة زمنية وفئة حتى تراجع المبيعات الأقرب لك.</p>`}</section>`;

  const deadline = order => {
    const clock=order.clock;
    if(!clock && !(order.sample && order.status==='pending'))return '';
    const buyer=order.status==='proposed';
    return `<div class="sr-clock${clock?.closed?' is-paused':''}">${ico('clock',17)}<div><b>${buyer?'مهلة التاجر للموافقة':'مهلة ردّك'} · بقي ${clock?.remaining ?? 52} دقيقة عمل</b>
      <small>${clock?.closed?'توقّف العدّ حتى بدء الدوام. ':''}${clock?.reminder?'أُرسل تذكير للتاجر. ':''}${clock?`تنتهي <bdi>${dateFor(clock.dueAt)} · ${timeFor(clock.dueAt)}</bdi>`: 'من أصل 60 دقيقة'}</small></div></div>`;
  };
  const note = o => ({
    pending:'التوصيل على المورّد. جهّز الطلب بعد تأكيده فقط.',
    proposed:'أنت ملتزم بالمتاح حتى ردّ التاجر أو انتهاء المهلة. يُؤكَّد الطلب بموافقته ويُلغى عند الرفض أو انتهاء المهلة دون ردّ.',
    accepted:(o.original?'وافق التاجر على التعديل. ':'')+'جهّز الكمية المتفق عليها مع هداياها وسلّمها لشركة التوصيل المعتمدة.',
    delivering:'استلمت شركة التوصيل الطلب. بانتظار وصوله إلى التاجر.',
    delivered:'استلم التاجر الطلب. بانتظار تحصيل المبلغ لإتمام البيع.',
    completed:'تسلّم التاجر الطلب وتم تحصيل المبلغ.',
    declined:o.reason || 'اعتذرت عن تلبية الطلب.',
    cancelled:o.reason?.includes('رفض')?'رفض التاجر التعديل فأُلغي الطلب.':o.reason || 'أُلغي الطلب.',
    expired:'انتهت مهلة الرد دون قبول الطلب.'
  })[o.status] || '';
  const total = (o,label='الإجمالي') => `<div class="supplier-order-total"><span>${label}</span><strong>${money(o.total)}</strong></div>`;
  const badge = o => `<span class="supplier-order-status supplier-order-status--${statusFor(o).tone}">${ico(statusFor(o).icon, 13)}${statusFor(o).label}</span>`;
  const owner = o => `<div class="supplier-order-merchant"><span class="supplier-order-merchant__avatar" aria-hidden="true">${esc(o.merchant.slice(0,1))}</span><div><b>${esc(o.merchant)}</b><small>${o.sample?esc(o.area)+' · مثال مستقل':`تاجر · <bdi>${esc(o.date)} · ${esc(o.when)}</bdi>`}</small></div></div>`;
  const samplePart = o => `<div class="supplier-order-part"><span class="supplier-order-part__media">${catalogMedia({src:o.image,illustration:o.illustration},o.item)}</span><div><b>${esc(o.item)}</b><small dir="ltr">${esc(o.fit)}</small><span class="supplier-order-part__meta"><i>${esc(o.category)}</i><strong>${esc(o.qty)}</strong></span></div></div>`;
  const endedWithoutDelivery = o => ['cancelled','declined','expired'].includes(o.status);
  const figures = (l,historical=endedWithoutDelivery(l)) => `<div class="sr-counts"><span>مدفوعة<b>${l.paid}</b></span><span>هدية<b>${l.free}</b></span><span>${historical?'العدد الأصلي':'للتسليم'}<b>${l.received}</b></span></div>`;
  const card = o => `<article class="supplier-order-card supplier-order-card--${statusFor(o).tone}" data-ref="${esc(o.token)}" data-order-id="${esc(o.id)}">
    <div class="supplier-order-card__head"><div><span class="supplier-order-number">${o.sample?'للقراءة فقط':o.exercise?'مثال تفاعلي':'طلب'} <b>${esc(o.id)}</b></span>${badge(o)}</div></div>
    ${owner(o)}
    ${o.sample?samplePart(o):`<div class="sr-items">${o.lines.map(l=>`<div><b>${esc(l.product.title)}</b><span>× ${l.received}</span></div>`).join('')}${figures(o)}</div>`}
    ${total(o,o.status==='proposed'?'الطلب الأصلي':'الإجمالي')}${o.status==='proposed'?total(o.proposal,'المقترح'):''}
    ${deadline(o)}
    ${o.status==='pending'?'':`<p class="supplier-order-result">${esc(note(o))}</p>`}
    <div class="supplier-order-actions"><button type="button" class="supplier-orders-${['pending','accepted'].includes(o.status)?'primary':'secondary'}" data-action="open-detail" data-ref="${esc(o.token)}" data-id="${esc(o.id)}">${!o.sample&&o.status==='pending'&&!readOnly()?'راجع الطلب':'عرض التفاصيل'}${ico('chevron',15)}</button></div>
  </article>`;
  const empty = filtered => `<section class="supplier-orders-empty" role="status"><span>${ico(filtered ? 'clipboard' : 'bell', 28)}</span><h2>${filtered ? 'ما في طلبات بهالفلاتر' : 'طابورك هادئ حاليًا'}</h2><p>${filtered ? 'جرّب تغيير التاريخ أو الفئة، أو امسح الفلاتر حتى تشوف باقي السجل.' : `عندما يرسل تاجر مقبول طلبًا جديدًا، سيظهر هنا مع مهلة رد تبلغ ${SUPPLIER_RESPONSE_WINDOW_MINUTES} دقيقة.`}</p>${filtered ? `<button type="button" class="supplier-orders-secondary" data-action="clear-advanced-filters">مسح الفلاتر${ico('chevron', 15)}</button>` : `<button type="button" class="supplier-orders-secondary" data-action="catalog">راجع الكتالوج${ico('chevron', 15)}</button>`}</section>`;

  const offline = () => `<div class="supplier-orders-offline" role="status">${ico('wifi', 16)}<span><b>أنت دون اتصال</b><small>نعرض آخر نسخة محفوظة للقراءة فقط. لا نرسل قبولًا أو اعتذارًا حتى يعود الاتصال.</small></span><button type="button" data-action="retry">حاول مرة ثانية</button></div>`;

  const runtime = runtimeState => {
    const copy = {
      missing: ['alert','الطلب غير متاح','تعذّر العثور على هذا الطلب في حسابك.','العودة إلى الإشعارات'],
      loading: ['clock', 'عم نجهّز طلبات التجار', 'ثواني وبنجيب آخر الطلبات وحالاتها من حسابك.', 'جارٍ التحميل…'],
      permission: ['shield', 'طلبات التجار للمورد المقبول فقط', 'لا يمكن فتح طابور الطلبات قبل قبول صفة المورد من الإدارة.', 'راجع حسابي'],
      error: ['alert', 'ما قدرنا نفتح الطلبات', 'صار عطل مؤقت، وما غيّرنا أي حالة. جرّب مرة ثانية.', 'إعادة المحاولة'],
      customer: ['shield', 'الطلبات للمورّد فقط', 'أنت في تجربة الزبون، لذلك لا نعرض طلبات التجار أو بيانات المورد هنا.', 'أتسوّق لنفسي']
    }[runtimeState];
    const action = runtimeState === 'missing' ? 'back' : runtimeState === 'permission' ? 'account' : runtimeState === 'customer' ? 'shop' : 'retry';
    return `<main class="supplier-orders-runtime supplier-orders-runtime--${runtimeState}" role="${runtimeState === 'error' ? 'alert' : 'status'}"><span class="supplier-orders-runtime__icon">${ico(copy[0], 31)}</span><h2>${copy[1]}</h2><p>${copy[2]}</p><button type="button" class="supplier-orders-primary" data-action="${action}">${copy[3]}${ico('chevron', 16)}</button>${runtimeState === 'customer' ? '<button type="button" class="supplier-orders-secondary supplier-orders-runtime-secondary" data-action="account">العودة إلى حسابي</button>' : ''}</main>`;
  };

  const skeleton = () => `<main class="supplier-orders-skeleton" aria-label="جارٍ تحميل طلبات التجار" aria-busy="true"><i class="line line--short"></i><i class="line"></i><i class="hero"></i><i class="line line--short"></i><div class="chips"><i></i><i></i><i></i></div>${[1, 2].map(() => '<div class="card"><i></i><span><b></b><small></small><em></em></span></div>').join('')}<p>عم نحمّل آخر حالة للطلبات…</p></main>`;

  const lineTitle = l => `<h3>${esc(l.product.title)}</h3><small>${l.oem?`<bdi dir="ltr">${esc(l.oem)}</bdi> · `:''}<bdi>${esc(l.product.cars)}</bdi></small>`;
  const tierLabel = line => {
    const terms=line.terms;
    const tiers=terms?.pricingActive && terms.legacyPricing ? terms.legacyTiers : terms?.catalogTiers;
    const tier=tiers?.findLast(row=>line.paid>=row.min);
    return tier && tiers.length>1 ? `<small>شريحة السعر من <bdi>${esc(tier.min)}</bdi> قطعة</small>` : '';
  };
  const breakdown = (l,historical=false) => l.paid ? `${figures(l,historical)}${tierLabel(l)}<div class="sr-math"><span>${money(l.unit)} × ${l.paid}</span><b>${money(l.total)}</b></div>`:'<strong>غير متاح · حُذف من المقترح</strong>';
  const quantities = o => o.lines.map((l,i)=>({listingId:l.listingId,paid:/^\d+$/.test(counts[i])?Number(counts[i]):NaN}));
  const preview = o => {
    const offer=api.proposal(o,quantities(o));
    if(!offer.ok)return `<p class="sr-hint" data-validation tabindex="-1">${esc(offer.reason)}</p>`;
    return changed(o,offer);
  };
  const changed = (o,next) => `<div class="sr-change">
    <h3>المقترح للتاجر</h3><small>التوصيل على المورّد بعد موافقة التاجر.</small>
    ${next.lines.map((l,i)=>`<div class="sr-line"><b>${esc(l.product.title)}</b>
      ${o.lines[i]?.paid!==l.paid?`<small>الأصل ${o.lines[i].paid} × ${money(o.lines[i].unit)} · هدية ${o.lines[i].free} · ${money(o.lines[i].total)}</small>`:'<small>دون تغيير</small>'}
      ${breakdown(l)}</div>`).join('')}
    ${total(o,'قبل التعديل')}${total(next,'بعد التعديل')}
    ${next.total>o.total?'<p class="sr-alert">ارتفع الإجمالي لأن الكمية الجديدة تتبع شريحة سعر مختلفة.</p>':''}
    ${next.reason?`<p>${esc(next.reason)}</p>`:''}
    </div>`;
  const lines = o => `${o.lines.map(l=>`<div class="sr-line">${lineTitle(l)}${breakdown(l,endedWithoutDelivery(o))}</div>`).join('')}${total(o)}`;
  const form = o => `${step==='propose'?`<p class="sr-hint">عدّل الكمية المدفوعة. أدخل صفرًا عند تعذّر توفير الصنف. يُحتسب السعر والبونص حسب شروط الطلب الأصلية.</p>
    ${o.lines.map((l,i)=>`<div class="sr-line">${lineTitle(l)}<label class="sr-qty"><span>المتاح من ${l.paid}<small>الحد الأدنى ${l.min}</small></span><input dir="ltr" inputmode="numeric" type="text" name="paid" value="${esc(counts[i])}" data-listing="${esc(l.listingId)}" data-index="${i}" aria-label="الكمية المتاحة من ${esc(l.product.title)}"></label></div>`).join('')}
    <div data-preview aria-live="polite">${preview(o)}</div>`:`${total(o)}<p class="sr-hint">سيُغلق الطلب ويصل سبب الاعتذار إلى التاجر.</p>`}
    <label class="sr-reason">${step==='propose'?'ملاحظة للتاجر (اختياري)':'سبب الاعتذار'}<textarea name="reason" rows="2" ${step==='decline'?'required':''}>${esc(reason)}</textarea></label>
    ${step==='propose'?`<p class="sr-hint">بعد الإرسال تلتزم بالكميات المقترحة حتى يردّ التاجر أو تنتهي مهلته. لا تبدأ التجهيز قبل موافقته.</p>`:''}`;
  const actionButton=(action,text,tone='secondary')=>`<button type="button" data-action="${action}" class="supplier-orders-${tone}">${text}</button>`;
  const controls = o => {
    if(o.sample)return '<p class="sr-hint">سجل للقراءة فقط. يمكنك الردّ على طلب وارد بانتظار قرارك.</p>';
    if(readOnly())return '<p class="sr-hint">دون اتصال · للقراءة فقط.</p>';
    if(o.status==='accepted')return actionButton('handoff','تأكيد استلام شركة التوصيل','primary');
    if(o.status!=='pending')return '';
    if(step)return actionButton('cancel-'+step,'رجوع')+actionButton('confirm-'+step,step==='propose'?'إرسال المقترح':'تأكيد الاعتذار',step==='propose'?'primary':'danger');
    return actionButton('accept','قبول الطلب','primary')+actionButton('propose','اقتراح المتاح')+actionButton('decline','اعتذار');
  };
  const detail = o => {
    const actions=controls(o);
    const title=step==='propose'?'اقتراح المتاح':step==='decline'?'اعتذار عن الطلب':o.sample?'للقراءة فقط':o.exercise?'مثال تفاعلي':'طلب';
    return `<div class="supplier-orders-backdrop" data-action="close-detail"></div>
      <section class="sr-detail" role="dialog" aria-modal="true" aria-labelledby="sr-title">
        <header><h2 id="sr-title">${title} <bdi>${esc(o.id)}</bdi></h2>
        <button type="button" class="supplier-orders-detail__close" data-action="close-detail" aria-label="إغلاق">${ico('x',20)}</button></header>
        <div class="sr-body" tabindex="0">${owner(o)}
          ${step?form(o):`${badge(o)}${deadline(o)}<p class="sr-hint">${esc(note(o))}</p>
          ${o.sample?samplePart(o)+total(o):o.status==='proposed'?changed(o,o.proposal):lines(o)}
          ${o.status==='completed'?saleCommission.example():''}
          ${o.original?`<details><summary>الطلب قبل الموافقة على التعديل</summary>${lines(o.original)}</details>`:o.status==='proposed'?`<details><summary>تفاصيل الطلب الأصلي</summary>${lines(o)}</details>`:''}`}
        </div>
        <div class="sr-footer"><p role="alert" ${error?'':'hidden'}>${esc(error)}</p>${actions?`<div class="sr-controls">${actions}</div>`:''}</div>
      </section>`;
  };
  const content = () => {
    if(!orders.length && params.get('from')==='notification')return runtime('missing');
    const list = scopedOrders();
    const visible = visibleOrders();
    const filtered = filter !== 'all' || advancedFiltersActive() || invalidDateRange();
    return `<main class="supplier-orders-main"><section class="supplier-orders-content">${hero(list)}${readOnly() ? offline() : ''}${summary(list)}<div class="supplier-orders-list-head"><div><span>سجل التوريد</span><h2>طلبات التجار</h2></div><small>${SparyCount.text(visible.length, 'order')}</small></div>${filters(list)}<details class="sr-filters" ${openFilters || advancedFiltersActive()?'open':''}><summary>التاريخ والفئة</summary>${advancedFilters()}</details><section class="supplier-orders-list" aria-label="قائمة طلبات التجار" aria-live="polite">${visible.length ? visible.map(card).join('') : empty(filtered)}</section></section></main>`;
  };

  const dock = () => `<nav class="dock supplier-orders-dock" aria-label="تنقل المورد"><button class="nav-item" type="button" data-action="catalog">${ico('box', 22)}<span class="nav-label">الكتالوج</span></button><button class="nav-item" type="button" data-action="offers">${ico('tag', 22)}<span class="nav-label">العروض</span></button><button class="nav-item nav-home" type="button" data-action="home"><span class="home-disc">${ico('store', 40)}</span><span class="nav-label">المورد</span></button><button class="nav-item" type="button" data-action="orders" aria-current="page">${ico('clipboard', 22)}<span class="nav-label">الطلبات</span></button><button class="nav-item" type="button" data-action="account">${ico('user', 22)}<span class="nav-label">حسابي</span></button></nav>`;

  const simulation=document.querySelector('#supply-time');
  const simulationLabels={closing:'إغلاق 22:00 بعد 5 دقائق عمل',resume:'استئناف الدوام',reminder:'تذكير التاجر',timeout:'انتهاء المهلة',deliver:'محاكاة تسلّم التاجر',collect:'محاكاة التحصيل'};
  function updateExamples(o) {
    if (!simulation) return;
    const keys=!o || o.sample || readOnly()?[]:o.status==='delivering'?['deliver']:o.status==='delivered'?['collect']:o.clock?
      ['closing','resume',...(o.clock.buyer?['reminder']:[]),'timeout']:[];
    simulation.hidden=!keys.length;
    simulation.innerHTML=keys.length?`<b>محاكاة منفصلة للطلب ${esc(o.id)} · ${esc(o.merchant)}</b>${keys.map(key=>`<button type="button" data-simulate="${key}">${simulationLabels[key]}</button>`).join('')}`:'';
  }
  function render(reset=false) {
    const scrollTop=app.querySelector('.supplier-orders-scroll')?.scrollTop || 0;
    const strip=app.querySelector('.supplier-orders-filters')?.scrollLeft || 0;
    const prior=app.querySelector('.sr-body');
    const offset=prior?.scrollTop || 0;
    const focus=document.activeElement;
    const caret=focus?.selectionStart;
    const active=focus?.dataset || {};
    refresh();
    const protectedView=!eligible();
    const selected=selectedOrder();
    const body=protectedView?runtime(isCustomerView?'customer':'permission'):state==='loading'?skeleton():state==='error'||failed?runtime('error'):content();
    app.innerHTML=`<div class="supplier-orders-shell${protectedView?' is-runtime':''}"><div class="supplier-orders-scroll" ${selected?'inert':''}>${protectedView?body:header()+body}</div>${protectedView?'':dock()}${selected?detail(selected):''}<p class="supplier-orders-sr-only" aria-live="polite"></p></div>`;
    updateExamples(selected);
    app.querySelector('.supplier-orders-scroll').scrollTop=scrollTop;
    const filters=app.querySelector('.supplier-orders-filters');
    if(filters)filters.scrollLeft=strip;
    const dialog=app.querySelector('.sr-detail');
    if(dialog) {
      app.querySelector('.supplier-orders-dock').inert=true;
      dialog.querySelector('.sr-body').scrollTop=reset?0:offset;
      const target=reset?dialog.querySelector('input,textarea'):Array.from(dialog.querySelectorAll('button,input,textarea')).find(el=>
        focus.name?el.name===focus.name && el.dataset.index===active.index:el.dataset.action===active.action && active.action);
      (target || dialog.querySelector('button')).focus({preventScroll:true});
      if(!reset && caret!=null && target?.setSelectionRange)target.setSelectionRange(caret,caret);
    } else {
      const target=[...app.querySelectorAll('button,[data-filter-field]')].find(el=>prior?el.dataset.ref===detailTriggerId:
        active.filterField?el.dataset.filterField===active.filterField:active.action && el.dataset.action===active.action && el.dataset.value===active.value);
      (target || (prior?app.querySelector('[aria-selected=true]'):null))?.focus({preventScroll:true});
    }
  }
  function sync() {
    if(!eligible()) { render();return; }
    const before=JSON.stringify(orders);
    refresh();
    if(before!==JSON.stringify(orders)||failed)render();
  }
  function alertUser(text) {
    error=text;
    const box=app.querySelector('.sr-footer [role=alert]');
    if(box){box.textContent=text;box.hidden=!text;}
  }
  const route=path=>{
    const dest=new URL(path,location.href);
    if(!path.startsWith('../../'))for(const key of ['persona','mode','supplier','scenario','embedded'])if(params.has(key))dest.searchParams.set(key,params.get(key));
    location.assign(path.startsWith('../SUP-')?SparyRoleContext.link(dest.href):dest.href);
  };
  function respond(o,action) {
    if(!o || !eligible() || readOnly())return;
    try {
      if(action==='propose'){
        const validation=app.querySelector('[data-preview] [data-validation]');
        if(validation){
          validation.focus({preventScroll:true});
          validation.scrollIntoView({block:'center'});
          return;
        }
      }
      if(action==='decline'&&!reason.trim()){
        app.querySelector('[name=reason]').focus();
        return alertUser('اكتب سبب الاعتذار ليصل إلى التاجر.');
      }
      if(o.sample)return;
      api.respond(o.token,action,{revision:o.revision,reason,lines:action==='propose'?quantities(o):undefined});
      clearForm();render(true);
    } catch (e) {
      sync();alertUser(e.message);
    }
  }
  simulation?.addEventListener('click',event=>{
    const key=event.target.closest('[data-simulate]')?.dataset.simulate;
    const o=selectedOrder();
    if(!key || !o || o.sample || readOnly() || !eligible())return;
    try { api.simulate(o.token,key);error='';render(true); }
    catch(e){alertUser(e.message);}
  });
  app.addEventListener('input',event=>{
    const field=event.target;
    if(!step)return;
    alertUser('');
    if(field.name==='reason')reason=field.value;
    if(field.name==='paid'){
      counts[field.dataset.index]=field.value.trim().replace(/[٠-٩]/g,d=>String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)));
      app.querySelector('[data-preview]').innerHTML=preview(selectedOrder());
    }
  });
  app.addEventListener('keydown',event=>{
    const dialog=app.querySelector('.sr-detail');
    if(!dialog)return;
    if(event.key==='Escape'){if(!step)selectedId=null;clearForm();render(true);return;}
    if(event.key!=='Tab')return;
    const fields=Array.from(dialog.querySelectorAll('button,.sr-body,summary,input,textarea'));
    if(event.shiftKey && document.activeElement===fields[0]){event.preventDefault();fields.at(-1).focus();}
    else if(!event.shiftKey && document.activeElement===fields.at(-1)){event.preventDefault();fields[0].focus();}
  });
  app.addEventListener('click',event=>{
    const button=event.target.closest('[data-action]');
    if(!button)return;
    const {action,ref,value}=button.dataset;
    if((action==='back'||action==='close-detail') && SparyBell.backToInbox())return;
    if(action==='account')return route('../SH-05-account/index.html?state=logged&from=supplier-orders');
    if(action==='shop')return route('../../index.html#as=customer');
    if(!eligible())return render();
    if(action==='filter'){filter=value;render();return;}
    if(action==='clear-advanced-filters'){filter='all';categoryFilter='all';dateFrom='';dateTo='';openFilters=false;render();return;}
    if(action==='open-detail'){detailTriggerId=selectedId=ref;clearForm();render(true);return;}
    if(action==='close-detail'){selectedId=null;clearForm();render();return;}
    const current=selectedOrder();
    if(action==='propose'||action==='decline'){
      if(current?.status!=='pending'||readOnly())return;
      clearForm();step=action;counts=current.lines?.map(l=>String(l.paid)) || [];render(true);return;
    }
    if(action==='cancel-decline'||action==='cancel-propose'){clearForm();render(true);return;}
    const decision={accept:'accept','confirm-decline':'decline','confirm-propose':'propose',handoff:'pickup'}[action];
    if(decision)return respond(current,decision);
    if(action==='retry'){if(state==='offline'||state==='error')state='default';render();return;}
    if(action==='back'||action==='home')return route('../SUP-02-supplier-space/index.html');
    if(action==='catalog')return route('../SUP-03-supplier-catalog/index.html?from=supplier-orders');
    if(action==='offers')return route('../SUP-06-supplier-offers/index.html?from=supplier-orders');
    if(action==='orders')app.querySelector('.supplier-orders-scroll').scrollTop=0;
  });
  app.addEventListener('change',event=>{
    const key=event.target.dataset.filterField;
    if(!key)return;
    if(key==='category')categoryFilter=event.target.value;
    if(key==='from')dateFrom=event.target.value;
    if(key==='to')dateTo=event.target.value;
    openFilters=true;render();
  });
  document.addEventListener('spary:rolechange',()=>render());
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)sync();});
  window.addEventListener('pageshow',sync);
  window.addEventListener('online',()=>render());
  window.addEventListener('offline',()=>render());
  setInterval(()=>{if(!document.hidden && orders.some(o=>o.clock))sync();},10000);
  if(params.getAll('ref').length===1)selectedId=params.get('ref');
  render();
})();
