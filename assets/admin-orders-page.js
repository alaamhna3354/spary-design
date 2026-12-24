(function () {
  'use strict';

  const app = document.querySelector('#admin-orders-app');
  const params = new URLSearchParams(location.search);
  const allowedStates = ['default', 'shipping', 'unknown', 'delivery-failed', 'manual-edit', 'cancel-sync', 'empty', 'loading', 'offline', 'error', 'permission'];
  let state = allowedStates.includes(params.get('state')) ? params.get('state') : 'default';
  let filter = 'all';
  let editStatus = '';
  let editReason = '';
  let feedback = '';

  const icon = (name, size = 20) => typeof ic === 'function' ? ic(name, size) : '';
  const safe = value => String(value ?? '').replace(/[&<>"']/g, character => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[character]));

  const orders = {
    default: [
      { id: 1042, status: 'shipping', label: 'قيد التوصيل', tone: 'info', merchant: 'مركز النشامى لقطع الكوري', connector: 'موصل شركة التوصيل', update: 'آخر مزامنة قبل 4 دقائق', note: 'كل الأجزاء مؤكّدة؛ الطلب خرج إلى التوصيل.', needs: false },
      { id: 1048, status: 'unknown', label: 'حالة خارجية مجهولة', tone: 'warning', merchant: 'قطع غيار أبو سليم', connector: 'موصل شركة التوصيل', update: 'قيمة غير معروفة قبل 8 دقائق', note: 'لم نغيّر حالة الطلب الداخلية بانتظار المراجعة.', needs: true },
      { id: 1049, status: 'delivered', label: 'تمّ التسليم', tone: 'done', merchant: 'الروّاد لقطع السيارات', connector: 'موصل شركة التوصيل', update: 'تأكيد التسليم قبل 21 دقيقة', note: 'تمّ التسليم، ولم يُثبت التحصيل بعد.', needs: false },
    ],
    shipping: [
      { id: 1042, status: 'shipping', label: 'قيد التوصيل', tone: 'info', merchant: 'مركز النشامى لقطع الكوري', connector: 'موصل شركة التوصيل', update: 'آخر مزامنة قبل 4 دقائق', note: 'خرجت الشحنة للتوصيل؛ لا يظهر ETA غير مصدره.', needs: false },
    ],
    unknown: [
      { id: 1048, status: 'unknown', label: 'حالة خارجية مجهولة', tone: 'warning', merchant: 'قطع غيار أبو سليم', connector: 'موصل شركة التوصيل', update: 'القيمة `DELIVERY_PENDING_REVIEW` قبل 8 دقائق', note: 'تبقى الحالة الداخلية كما هي، ويسجّل التنبيه للمراجعة.', needs: true },
    ],
    'delivery-failed': [
      { id: 1050, status: 'confirmed', label: 'فشل إرسال الشحنة', tone: 'error', merchant: 'مؤسسة السرو لقطع السيارات', connector: 'موصل شركة التوصيل', update: 'فشل مستمر بعد محاولات تلقائية', note: 'إذا استمر الفشل 30 دقيقة يظهر تنبيه الإدارة، ولا نعلن نجاح الإرسال.', needs: true },
    ],
    'cancel-sync': [
      { id: 1051, status: 'cancel-sync', label: 'إلغاء لم يتزامن', tone: 'error', merchant: 'الروّاد لقطع السيارات', connector: 'موصل شركة التوصيل', update: 'طلب الإلغاء قبل 6 دقائق', note: 'أُلغي الطلب في سبيري. مزامنة الشحنة مع الناقل قيد المتابعة.', needs: true },
    ],
    'manual-edit': [
      { id: 1048, status: 'unknown', label: 'حالة خارجية مجهولة', tone: 'warning', merchant: 'قطع غيار أبو سليم', connector: 'موصل شركة التوصيل', update: 'القيمة غير معروفة قبل 8 دقائق', note: 'أي تغيير يدوي يحتاج حالة جديدة وسببًا محفوظًا.', needs: true },
    ],
  };

  const sourceKey='spary-admin-operations-v1';
  const hub=params.get('from')==='root-review';
  const live=params.get('persona')==='admin' && !hub;
  let blocked=['persona','role','mode','as','state','order','ref'].some(k=>params.getAll(k).length>1) ||
    ['permission','denied','guest','unauthorized','blocked','locked'].includes(params.get('state')) ||
    !hub && ['persona','role','mode','as'].some(k=>params.has(k) && params.get(k)!=='admin');
  const session=document.getElementById('admin-session');
  if (session && !blocked && !hub && !params.has('embedded') && window===parent) session.hidden=false;
  const readonly=()=>state==='offline' || !navigator.onLine || blocked;
  const labels={shipping:'قيد التوصيل',confirmed:'مؤكد قبل التوصيل',delivered:'تمّ التسليم',failed:'تعذّر التسليم',
    refused:'رفض الاستلام',cancelled:'ملغى'};
  const stamp=t=>new Date(t).toLocaleString('ar-JO-u-nu-latn',{dateStyle:'short',timeStyle:'medium'});
  let active=null,scoped=[],visible=[],dialog=null,editError='',tone='info';
  function resetEdit() {
    active=null;editReason='';editStatus='';editError='';
    if (state==='manual-edit') {
      state='unknown';
      const url=new URL(location.href);
      url.searchParams.set('state',state);
      history.replaceState(history.state,'',url);
    }
  }
  function audit() {
    const data=JSON.parse(sessionStorage.getItem(sourceKey) || '{}');
    if (!data || Array.isArray(data) || typeof data!=='object') throw Error();
    return data;
  }
  function append(item,entry) {
    const data=audit();
    const events=data[item.key] || [];
    if (events.length!==item.events.length) throw Error();
    events.push({...entry,at:new Date().toISOString(),ref:'ADM-'+crypto.randomUUID().slice(0,8).toUpperCase()});
    data[item.key]=events;
    sessionStorage.setItem(sourceKey,JSON.stringify(data));
  }
  function example(item,data) {
    const key='sample-'+item.id;
    const events=data[key] || [],last=events.at(-1),changed=last?.kind==='manual';
    const ok=last?.kind==='sync-success';
    const status=changed?last.status:ok?'cancelled':item.status;
    return {...item,key,status,events,original:item.label,external:item.update,
      label:changed?labels[status]:ok?'تأكّدت مزامنة الإلغاء':item.label,
      needs:item.needs && !changed && !ok,failed:last?.kind==='sync-failed',
      tone:changed?'info':ok?'done':item.tone,
      update:last?stamp(last.at):item.update,
      note:changed?'تعديل إداري موثّق في المعاينة. بقيت آخر حالة خارجية في السجل.':
        ok?'ورد إثبات المزامنة في المحاكاة فقط.':last?.kind==='sync-failed'?'لم يصل تأكيد الناقل. لا يزال الإلغاء مسجّلًا في سبيري.':item.note};
  }
  function sessionOrder(o) {
    const last=o.events.at(-1);
    return {...o,key:o.token,live:true,status:o.pending?'cancel-sync':'cancelled',needs:o.pending,
      label:o.pending?(o.failed?'فشلت مزامنة الإلغاء':'بانتظار مزامنة الإلغاء'):'تأكّدت مزامنة الإلغاء',
      tone:o.pending?'error':'done',connector:'شحنة من هذه الجلسة',
      update:last?stamp(last.at):'—',note:o.pending?'إلغاء الكمية نافذ في سبيري. لم يصل إثبات مزامنة الشحنة.':'تم تأكيد مزامنة الشحنة في المحاكاة.'};
  }
  function records() {
    if (blocked || state==='empty') return [];
    const data=audit();
    const all=[...orders.default,...orders['delivery-failed'],...orders['cancel-sync']];
    const base=orders[state] && state!=='default'?orders[state]:all;
    const actual=live && ['default','cancel-sync','offline'].includes(state)?retailResponse.syncRows().map(sessionOrder):[];
    const rows=[...actual,...base.map(item=>example(item,data))];
    if (params.has('order') || params.has('ref')) return rows.filter(o=>String(o.id)===params.get('order') &&
      (o.live?o.token===params.get('ref'):!params.has('ref')));
    return rows;
  }
  function actions(order) {
    const button=(action,text)=>`<button type="button" class="admin-orders-secondary" data-action="${action}" data-id="${order.id}" data-key="${safe(order.key)}">${text}</button>`;
    let decision='';
    if (!readonly() && order.needs && !active) decision=order.status==='cancel-sync'
      ?button('retry','إعادة محاولة المزامنة'):button('manual-edit','فتح المراجعة');
    return decision+button('open-detail','فتح سجل الطلب');
  }
  function openLog(order) {
    if (dialog || blocked) return;
    const box=document.createElement('dialog');
    dialog=box;box.className='admin-log';box.dir='rtl';
    box.setAttribute('aria-labelledby','audit-heading');
    const events=order.events.map(e=>`<li>
      <b>${safe(e.label)}</b><small>${safe(stamp(e.at))} · <bdi dir="ltr">${safe(e.ref)}</bdi></small>
      ${e.kind==='manual'?`<p>الحالة السابقة · ${safe(e.before)}<br>الحالة الجديدة · ${safe(labels[e.status])}</p>`:''}
      ${e.reason?`<p>${safe(e.reason)}</p>`:''}
      ${e.changeRef?`<small>العملية المرتبطة · <bdi dir="ltr">${safe(e.changeRef)}</bdi></small>`:''}
      <small>${e.kind==='manual'?'مسؤول الطلبات · تعديل محلي':e.kind==='cancel-units'?'الزبون · إلغاء محلي':'محاكاة التوصيل'}</small>
    </li>`).join('');
    const receipt=order.events.find(e=>e.kind==='collected');
    box.innerHTML=`<header><div><h2 id="audit-heading">سجل طلب ${order.id}</h2><small>${safe(order.merchant)}</small></div>
      <button aria-label="إغلاق السجل" data-action="close-log">${icon('x',20)}</button></header>
      <p>${safe(order.label)} · ${safe(order.connector)}</p>
      <ol>${order.live?'':`<li><b>${safe(order.original)}</b><small>${safe(order.external)}</small></li>`}${events}</ol>
      <p>مرجع التحصيل · ${receipt?safe(receipt.ref):'لا يوجد إثبات تحصيل'}</p><p>مرجع ردّ المال · لا يوجد إثبات ردّ</p>`;
    document.body.append(box);
    box.querySelector('button').onclick=()=>box.close();
    box.onclose=()=>{box.remove();dialog=null;};
    box.showModal();
  }
  function proofTools(list) {
    const failed=list.filter(o=>o.needs && o.status==='cancel-sync' && o.failed);
    if (!failed.length || readonly()) return '';
    return `<details class="admin-proof"><summary>أداة معاينة · محاكاة ورود إثبات من الناقل</summary>
      <p>لفحص الحالة بعد تعثّر سابق. لا تتصل الأداة بالناقل.</p>
      ${failed.map(o=>`<button class="admin-orders-secondary" data-action="sync-proof" data-id="${o.id}" data-key="${safe(o.key)}">ورود إثبات للطلب ${o.id}${o.live?' · '+safe(o.token.slice(0,8)):''}</button>`).join('')}</details>`;
  }
  function editPanel(o) {
    return `<section class="admin-edit-panel" data-id="${o.id}" aria-labelledby="admin-edit-title">
      <div class="admin-section-head"><div><span>تدخل إداري · معاينة</span><h2 id="admin-edit-title">تعديل حالة طلب ${o.id}</h2></div></div>
      <p>${safe(o.merchant)} · ${safe(o.label)}</p>
      <label>الحالة الجديدة<select data-field="status"><option value="">اختر الحالة</option>
      ${Object.entries(labels).map(([k,label])=>`<option value="${k}" ${k===editStatus?'selected':''}>${label}</option>`).join('')}</select></label>
      <label>سبب التعديل · إلزامي<textarea data-field="reason" maxlength="400" rows="3" placeholder="اكتب سبب التدخل الإداري…">${safe(editReason)}</textarea></label>
      <div class="admin-edit-boundary">${icon('shield',15)}سنسجّل الحالة السابقة والجديدة والسبب ووقت التغيير محليًا. لا يتغيّر سجل الناقل.</div>
      ${editError?`<p role="alert" tabindex="-1">${safe(editError)}</p>`:''}
      <div class="admin-edit-actions"><button type="button" class="admin-orders-primary" data-action="manual-save" data-id="${o.id}" ${!editReason.trim()||!editStatus||readonly()?'disabled':''}>حفظ التعديل ${icon('check',15)}</button>
      <button type="button" class="admin-orders-secondary" data-action="manual-cancel">رجوع دون حفظ</button></div></section>`;
  }
  function stateMeta() {
    if (['unknown','delivery-failed','cancel-sync'].includes(state) && scoped.length && !scoped.some(o=>o.needs)) {
      return state==='cancel-sync'?['تأكّدت المزامنة','إثبات في المحاكاة','good','check']:
        ['حُفظ التعديل','آخر حالة للناقل في السجل','good','check'];
    }
    return {
      default: ['طابور التشغيل', 'الحالة الداخلية ومصدر التحديث', 'good', 'check'],
      shipping: ['قيد التوصيل', 'آخر حالة من الموصل', 'info', 'truck'],
      unknown: ['تحتاج مراجعة', 'حالة خارجية لم تُطابق', 'warning', 'alert'],
      'delivery-failed': ['فشل تكامل', 'إرسال الشحنة يحتاج متابعة', 'error', 'alert'],
      'manual-edit': ['تعديل موثّق', 'سبب التغيير إلزامي', 'warning', 'edit'],
      'cancel-sync': ['متابعة مزامنة الإلغاء', 'بانتظار تأكيد الموصل', 'error', 'ret'],
      offline: ['قراءة فقط', 'آخر نسخة محفوظة', 'offline', 'globe'],
    }[state] || ['طابور التشغيل', 'الحالة الداخلية ومصدر التحديث', 'good', 'check'];
  }

  function topbar() {
    const [label, hint, tone, symbol] = stateMeta();
    return `<header class="admin-orders-topbar"><div class="admin-orders-topbar__row"><button class="admin-orders-topbar__back" type="button" data-action="back" aria-label="رجوع">${icon('back', 19)}</button><div class="admin-orders-topbar__brand" aria-label="Spary">${typeof LOCKUP === 'string' ? LOCKUP : 'Spary'}</div><span class="admin-orders-topbar__spacer" aria-hidden="true"></span></div><div class="admin-orders-topbar__copy"><span>تشغيل الطلبات والتكامل</span><h1>الطلب واضح، <em>والقرار موثّق.</em></h1><p>راقب الحالة من مصدرها، وتدخّل فقط عندما يحتاج الربط أو الطلب مراجعة.</p><div class="admin-orders-topbar__status admin-orders-topbar__status--${tone}">${icon(symbol, 13)}${label} · ${hint}</div></div></header>`;
  }

  function summary(list) {
    return `<section class="admin-orders-summary" aria-label="ملخّص القائمة قبل التصفية">
      <div><b>${list.length}</b><span>إجمالي القائمة</span></div>
      <div><b>${list.filter(o=>o.needs).length}</b><span>بحاجة لإجراء</span></div>
      <div><b>${list.filter(o=>o.needs && o.tone==='error').length}</b><span>تنبيهات الربط</span></div></section>`;
  }
  const isDelivery = order => ['shipping','delivered','confirmed','failed','refused','cancel-sync'].includes(order.status);
  function filters(list) {
    const deliveryCount = list.filter(isDelivery).length;
    const needsCount = list.filter(order => order.needs).length;
    return `<nav class="admin-orders-filters" aria-label="فلترة عمليات الطلبات" role="tablist"><button type="button" role="tab" aria-selected="${filter === 'all'}" data-action="filter" data-filter="all">الكل <small>${list.length}</small></button><button type="button" role="tab" aria-selected="${filter === 'delivery'}" data-action="filter" data-filter="delivery">التوصيل <small>${deliveryCount}</small></button><button type="button" role="tab" aria-selected="${filter === 'needs'}" data-action="filter" data-filter="needs">يحتاج إجراء <small>${needsCount}</small></button></nav>`;
  }

  function orderIcon(order) {
    return order.tone === 'done' ? 'check' : order.tone === 'error' ? 'alert' : order.tone === 'warning' ? 'help' : 'truck';
  }

  function orderCard(order) {
    return `<article class="admin-order-card admin-order-card--${order.tone}" data-id="${order.id}" data-key="${safe(order.key)}"><header class="admin-order-card__head"><div><span>طلب <b dir="ltr">${order.id}</b> ${order.live?'<bdi dir="ltr">'+safe(order.token.slice(0,8))+'</bdi>':'· مثال'}</span><strong>${icon(orderIcon(order), 13)}${safe(order.label)}</strong></div><small>${safe(order.connector)}</small></header><div class="admin-order-card__body"><div class="admin-order-card__merchant"><span>${icon('store', 16)}</span><div><b>${safe(order.merchant)}</b><small>تاجر الطلب · بيانات تشغيلية</small></div></div><div class="admin-order-card__meta"><span>${icon('clock', 13)}${safe(order.update)}</span><span>${icon('shield', 13)}سجل مصدر الحالة</span></div><p class="admin-order-card__note">${safe(order.note)}</p>${actions(order)}</div></article>`;
  }

  function incidentNotice() {
    if (readonly()) return `<div class="admin-orders-notice admin-orders-notice--offline" role="status">${icon('globe', 16)}<span><b>أنت دون اتصال</b><small>نعرض آخر نسخة محفوظة للقراءة فقط. لا تعديل ولا إعادة مزامنة حتى يعود الاتصال.</small></span></div>`;
    if (!scoped.some(o=>o.needs)) return '';
    if (state === 'unknown') return `<div class="admin-orders-notice admin-orders-notice--warning" role="alert">${icon('alert', 16)}<span><b>الحالة المجهولة لا تغيّر حالة الطلب</b><small>سجّلنا القيمة الخارجية للمراجعة، وتبقى حالة المنصة كما هي حتى تطابقها الإدارة.</small></span></div>`;
    if (state === 'delivery-failed') return `<div class="admin-orders-notice admin-orders-notice--error" role="alert">${icon('alert', 16)}<span><b>تعطّل الربط يحتاج متابعة</b><small>تُعاد المحاولة تلقائيًا، ويظهر التنبيه بعد استمرار الفشل حسب إعدادات الإدارة.</small></span></div>`;
    if (state==='cancel-sync' && scoped.some(o=>o.status==='cancel-sync')) return `<div class="admin-orders-notice admin-orders-notice--error" role="alert">${icon('ret', 16)}<span><b>الإلغاء نافذ في سبيري</b><small>ننتظر تأكيد مزامنة الشحنة من الناقل.</small></span></div>`;
    return '';
  }

  function runtimePanel(kind) {
    const content = {
      loading: ['clock', 'عم نجهّز طابور التشغيل', 'نحدّث الطلبات وحالات الموصل من المصدر.', 'جارٍ التحميل…'],
      error: ['alert', 'ما قدرنا نجيب حالات الطلبات', 'صار عطل مؤقت. لا يوجد أي تعديل محلي على الحالات.', 'إعادة المحاولة'],
      permission: ['shield', 'الوصول مقيد', 'هذا السطح يحتاج صلاحية إدارة الطلبات والتكاملات.', 'راجع الصلاحية'],
    }[state];
    if (!content) return '';
    return `<main class="admin-orders-runtime admin-orders-runtime--${state}" role="${state === 'error' ? 'alert' : 'status'}"><span>${icon(content[0], 30)}</span><h2>${content[1]}</h2><p>${content[2]}</p><button type="button" class="admin-orders-primary" data-action="${state === 'error' ? 'retry' : 'back'}">${content[3]} ${icon('chev', 16)}</button></main>`;
  }

  function focus(selector) {
    const target=app.querySelector(selector);
    target?.focus({preventScroll:true});
    target?.scrollIntoView({block:'nearest'});
  }
  function render() {
    if (!app) return;
    if (blocked) state='permission';
    if (['loading','error','permission'].includes(state)) {
      visible=[];app.innerHTML=topbar()+runtimePanel(state);return;
    }
    let list;
    try {list=records();}
    catch {
      if (!active) {state='error';app.innerHTML=topbar()+runtimePanel(state);return;}
      list=scoped;editError='تعذّر فتح السجل. احتفظنا بمدخلاتك، تحقّق من التخزين وأعد المحاولة.';
    }
    if (active && !list.some(o=>o.key===active.key)) {
      resetEdit();feedback='لم يعد الطلب المحدد متاحًا للمراجعة.';tone='alert';
    }
    scoped=list;
    visible=filter==='needs'?list.filter(o=>o.needs):filter==='delivery'?list.filter(isDelivery):list;
    const empty=params.has('order') || params.has('ref')?'لم نجد الطلب المحدّد في هذا السجل.':'لا توجد طلبات ضمن هذا الفلتر.';
    const scope=live?'معاينة الإدارة · طلبات الجلسة وأمثلة مستقلة':'معاينة الإدارة · أمثلة مستقلة فقط';
    app.innerHTML=`${topbar()}<main class="admin-orders-main">
      <small class="admin-scope">${scope}</small>
      ${feedback?`<div class="admin-orders-feedback" tabindex="-1" role="${tone==='alert'?'alert':'status'}">${icon(tone==='success'?'check':tone==='alert'?'alert':'info',16)}${safe(feedback)}</div>`:''}
      ${incidentNotice()}${summary(list)}
      <section class="admin-orders-list-head"><div><span>مركز التشغيل</span><h2>راقب، ثم <em>وثّق القرار.</em></h2></div>
        <small role="status">المعروض ${visible.length} من ${list.length}</small></section>
      ${filters(list)}${active?editPanel(active):''}${proofTools(visible)}
      <section class="admin-orders-list" aria-label="طلبات تحت المراقبة">
      ${visible.map(orderCard).join('') || `<div class="admin-orders-empty"><h2>${empty}</h2></div>`}</section>
      <p class="admin-orders-footnote">${icon('shield',14)}معاينة محلية. صلاحيات التشغيل الفعلية يحددها الخادم.</p></main>`;
    if (active) app.querySelectorAll('[data-action="filter"]').forEach(button=>button.disabled=true);
  }
  function syncSave() {
    const submit=app.querySelector('[data-action=manual-save]');
    if (submit) submit.disabled=!editReason.trim() || !Object.hasOwn(labels,editStatus) || readonly();
  }
  function preservationError(text) {
    editError=text;
    render();
    focus('.admin-edit-panel [role=alert]');
  }
  function syncCarrier(order,proof) {
    if (readonly() || order.status!=='cancel-sync' || !order.needs || proof && !order.failed) return;
    const kind=proof?'sync-success':'sync-failed';
    try {
      if (order.live) {
        const result=retailResponse.adminSync(order,kind);
        if (!result.ok) throw Error();
      } else {
        append(order,{kind,label:proof?'تأكيد المزامنة في المثال':'تعذّرت إعادة المزامنة',reason:proof?'ورد إثبات في المحاكاة فقط.':'ما زلنا بانتظار ردّ الناقل.'});
      }
      feedback=proof?'ورد إثبات مزامنة الطلب '+order.id+' في المحاكاة.':'طلب '+order.id+' · لم يصل إثبات الناقل. المزامنة قيد المتابعة.';
      tone=proof?'success':'alert';
    } catch { feedback='تعذّر حفظ نتيجة المحاولة للطلب '+order.id+'. بقيت حالته السابقة.';tone='alert'; }
    render();focus('.admin-orders-feedback');
  }
  app.addEventListener('click',event=>{
    const button=event.target.closest('button[data-action]');
    if (!button || button.disabled) return;
    const action=button.dataset.action;
    if (action==='back') {if(history.length>1)history.back();return;}
    if (blocked) return;
    if (action==='retry' && state==='error') {state='default';render();return;}
    if (action==='filter' && !active) {
      filter=button.dataset.filter;feedback='';render();focus('[data-action=filter][aria-selected=true]');return;
    }
    const order=visible.find(o=>o.key===button.dataset.key && String(o.id)===button.dataset.id);
    if (action==='open-detail' && order) return openLog(order);
    if (action==='manual-cancel') {feedback='';resetEdit();render();focus('[aria-selected=true]');return;}
    if (readonly())return;
    if (action==='manual-edit' && order?.needs && !order.live && !active && order.status!=='cancel-sync') {
      resetEdit();active=order;feedback='';render();focus('[data-field=status]');return;
    }
    if (action==='manual-save' && active && editReason.trim() && Object.hasOwn(labels,editStatus)) {
      if (String(active.id)!==button.dataset.id || !visible.some(o=>o.key===active.key))
        return preservationError('اختلف مرجع الطلب. ارجع إلى القائمة وتحقّق منه.');
      try {
        append(active,{kind:'manual',label:'تعديل حالة الطلب',before:active.label,status:editStatus,reason:editReason.trim()});
      } catch {return preservationError('تعذّر حفظ التعديل. بقي السبب والحالة في النموذج. تحقّق من التخزين وأعد المحاولة.');}
      tone='success';feedback='حُفظ تعديل الطلب '+active.id+' في سجل المعاينة.';
      resetEdit();render();focus('.admin-orders-feedback');return;
    }
    if ((action==='retry' || action==='sync-proof') && order && !active) syncCarrier(order,action==='sync-proof');
  });
  app.addEventListener('input',event=>{
    if (event.target.matches('[data-field=reason]')) {editReason=event.target.value;syncSave();}
  });
  app.addEventListener('change',event=>{
    if(event.target.matches('[data-field=status]')) {editStatus=event.target.value;syncSave();}
  });
  document.addEventListener('spary:rolechange',event=>{
    if (event.detail?.role!=='admin') {
      blocked=true;dialog?.close();resetEdit();render();
    }
  });
  for (const event of ['offline','online','pageshow']) window.addEventListener(event,e=>{
    if (e.type==='pageshow' && !e.persisted)return;
    if (active) editError=readonly()?'انقطع الاتصال. بقيت مدخلاتك، انتظر عودة الاتصال.':'عاد الاتصال. راجع الحالة والسبب قبل الحفظ.';
    render();
  });
  if (state==='manual-edit' && !blocked) {
    try { active=records().find(o=>o.needs && !o.live) || null; }
    catch { state='error'; }
  }
  render();
}());
