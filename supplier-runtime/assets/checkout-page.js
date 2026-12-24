(() => {
  'use strict';
  const app=document.querySelector('#checkout-app');
  if(!app)return;
  const params=new URLSearchParams(location.search);
  const api=window.retailOrders,book=window.retailAddresses,flow=window.SparyShopping;
  const safe=value=>String(value??'').replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;',"'":'&#39;'}[char]));
  const icon=(name,size=20)=>ic(name,size);
  const format=n=>Number(n).toFixed(3);
  const money=n=>`<bdi class="co-money" dir="ltr">${format(n)} د.أ</bdi>`;
  const offline=()=>params.get('state')==='offline' || !navigator.onLine;
  const guest=()=>flow.retailScope()==='guest' || params.get('state')==='guest';
  let state,plan,selectedAddress,receipt,pending='',warning='',locked=false;
  const pageState=()=>new URLSearchParams(location.search);
  function refresh() {
    state=pageState().get('state') || 'default';
    receipt=null;plan=null;pending='';selectedAddress=null;warning='';
    if(guest()){state='guest';return;}
    if(!api.eligible() || !book.allowed()){state='denied';return;}
    try {
      if(state==='success'){
        const q=pageState();
        if(q.getAll('order').length===1 && q.getAll('ref').length<=1){
          const found=api.get(q.get('order'));
          if(found && (!q.has('ref')||found.token===q.get('ref')))receipt=found;
        } else if(!q.has('order')&&!q.has('ref'))receipt=api.latest();
        if(!receipt){state='not-found';return;}
        plan=receipt;selectedAddress=receipt.address;return;
      }
      pending=api.pending();
      if(pending){state='pending';return;}
      if(['loading','error','empty'].includes(state))return;
      selectedAddress=state==='address'?null:book.selected();
      plan=api.review(selectedAddress);
      if(!plan.groups.length && !plan.missing.length){
        state=plan.reason?.includes('السلة فارغة')?'empty':'error';
        warning=state==='error'?plan.reason:'';
        return;
      }
      state=selectedAddress?'default':'address';
    } catch {state='error';warning='تعذّر فتح البيانات المحلية. لم يتغيّر طلبك.';}
  }
  function progress(stage) {
    return `<ol class="checkout-progress" aria-label="تقدم الطلب">${['السلة','العنوان','المراجعة','التأكيد'].map((label,i)=>
      `<li class="${i<stage?'is-complete':i===stage?'is-active':''}" ${stage===i?'aria-current="step"':''}>${i<stage?`<span>${icon('check',14)}</span>`:`<span>${i+1}</span>`}<small>${label}</small></li>`).join('')}</ol>`;
  }
  function topbar() {
    const current={
      success:['تم إرسال الطلب','بانتظار تأكيد التجّار.',3],
      pending:['نتيجة الإرسال','مراجعة حالة العملية السابقة.',3],
      address:['عنوان التوصيل','اختر وجهة الطلب للانتقال إلى المراجعة.',1],
      default:['مراجعة الطلب','راجع العنوان وحصّة كل متجر قبل التأكيد.',2]
    }[state];
    return `<header class="checkout-topbar">
      <div class="checkout-topbar__row"><div class="checkout-topbar__brand" aria-label="Spary">${LOCKUP}</div><div class="checkout-topbar__actions">
        <button class="checkout-topbar__action" type="button" data-action="back" aria-label="رجوع">${icon('back',20)}</button>
        ${api.eligible()?`${SparyBell.button('customer',icon('bell',19),'checkout-topbar__action')}`:''}</div></div>
      <div class="checkout-topbar__copy"><h1>${current?.[0]||'إتمام الطلب'}</h1>${current?`<p>${current[1]}</p>`:''}</div>${current?progress(current[2]):''}
      </header>`;
  }
  function addressSection(selected = state !== 'address') {
    return `<section class="checkout-section checkout-address-section" aria-labelledby="checkout-address-title">
      <div class="checkout-section__head">
        <div><h2 id="checkout-address-title">عنوان التوصيل</h2><p>وين تحب يوصل طلبك؟</p></div>
        ${selected?'<button class="checkout-text-button" type="button" data-action="address">تغيير</button>':''}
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

  const years=text=>safe(text).replace(/\d{4}[–-]\d{4}/g,'<bdi dir="ltr">$&</bdi>');
  const imageSrc=item=>item.pic?'../../assets/'+item.pic:item.n==='pads_f'?'../../assets/offer-placeholder.webp':img(nm(item.n).img,item.bg,item.id);
  function needsCheck(item){
    if(item.universal===true || /كل السيارات|مقاس عام/.test(item.cars))return false;
    const car=carPreference.read(flow.retailScope());
    const span=item.cars?.match(/(\d{4})[–-](\d{4})/);
    return item.cond==='used' || !car || !span || car.mk!==item.mk || car.md!==item.md || Number(car.yr)<Number(span[1]) || Number(car.yr)>Number(span[2]);
  }
  function lineView(line) {
    const p=line.product;
    return `<div class="checkout-item co-line" data-item="${p.id}">
      <img loading="lazy" src="${safe(imageSrc(p))}" alt="">
      <div class="checkout-item__copy"><b>${safe(p.name)}</b><small>${years(p.cars)}</small>
        <small>${p.cond==='used'?'مستعملة':'جديدة'}${p.oem?` · <bdi dir="ltr">${safe(p.oem)}</bdi>`:''}</small>
      </div>
      <div class="co-line-price"><span>${money(line.unit)} × ${line.qty}</span><strong>${money(line.total)}</strong></div>
      ${needsCheck(p)?`<div class="co-check">${icon('alert',17)}<span>${p.cond==='used'?'توافق هذه القطعة المستعملة غير مؤكّد.':'تحقّق من ملاءمة القطعة لسيارتك.'}</span>
      <button class="checkout-text-button" type="button" data-id="${p.id}" data-action="verify-fit" aria-label="التحقّق من ${safe(p.name)}">راجع القطعة</button></div>`:''}
    </div>`;
  }
  function reviewSection(){
    return `<section class="checkout-section checkout-review-section" aria-labelledby="review-title">
      <div class="checkout-section__head"><div><h2 id="review-title">قطع الطلب</h2><p>${SparyCount.text(plan.groups.length,'store')} · سعر الوحدة والكمية</p></div><button class="checkout-text-button" type="button" data-action="cart">تعديل السلة</button></div>
      ${plan.missing.length?`<div class="co-alert" role="alert">${plan.missing.map(row=>`<b>قطعة غير متاحة × ${row.qty}</b>`).join('')}<p>لم تُحتسب في الملخّص. أزلها من السلة قبل تأكيد الطلب.</p><button class="checkout-secondary" type="button" data-action="fix-cart">مراجعة غير المتاح</button></div>`:''}
      <div class="checkout-merchant-list">${plan.groups.map(g=>`<section class="checkout-merchant-group" data-store="${safe(g.tr)}">
        <header><span class="checkout-merchant-group__icon">${icon('store',16)}</span><div><h3>${safe(g.name)}</h3><small>${safe(TR[g.tr]?.area)}</small></div></header>
        <div class="checkout-items">${g.items.map(lineView).join('')}</div>
        <footer><span>قطع هذا المتجر</span><strong>${money(g.subtotal)}</strong></footer>
        <span class="checkout-merchant__delivery${g.free?' is-free':''}">${icon('truck',15)}<span>${g.free?'التوصيل على المتجر':`حصّتك من التوصيل ${money(g.customer)}`}${g.enabled && g.threshold>0?` · حدّ المجانية ${money(g.threshold)}`:''}</span></span>
        </section>`).join('')}</div></section>`;
  }
  function changes(){
    const old=plan.before;
    if(!plan.changed || !old)return '';
    const details=[];
    for(const group of plan.groups){
      const prev=old.groups.find(g=>g.tr===group.tr);
      if(!prev)continue;
      const label=safe(group.name);
      for(const line of group.items){
        const last=prev.items.find(l=>line.id===l.id);
        if(!last)continue;
        if(line.unit!==last.unit)details.push(`${safe(line.product.name)} · ${safe(group.name)}<br>سعر الوحدة من ${money(last.unit)} إلى ${money(line.unit)}`);
        else if(JSON.stringify(line.product.offer)!==JSON.stringify(last.product.offer)){
          const duration=l=>!l.product.offer?'لا عرض':l.product.offer.endsAt?'ينتهي '+safe(l.product.offer.endsAt):'لا ينتهي';
          details.push(`تغيّر العرض على ${safe(line.product.name)} من ${label}.${duration(last)!==duration(line)?`<br>سابقًا ${duration(last)}، والآن ${duration(line)}`:''}`);
        }
      }
      if(prev.customer!==group.customer || prev.threshold!==group.threshold || prev.enabled!==group.enabled || prev.fee!==group.fee){
        const rule=g=>!g.enabled?'متوقّف':g.threshold===0?'دون حدّ أدنى':money(g.threshold);
        const limitChanged=prev.threshold!==group.threshold || prev.enabled!==group.enabled;
        const limit=limitChanged?`<br>حدّ المجانية من ${rule(prev)} إلى ${rule(group)}`:'';
        const charge=prev.customer!==group.customer?`<br>حصّتك من ${money(prev.customer)} إلى ${money(group.customer)}`:'';
        details.push(`تغيّر توصيل ${label}${limit}${charge}`);
      }
    }
    if(old.subtotal!==plan.subtotal)details.push(`القطع من ${money(old.subtotal)} إلى ${money(plan.subtotal)}`);
    if(old.delivery!==plan.delivery && plan.missing.length)details.push(`التوصيل من ${money(old.delivery)} إلى ${money(plan.delivery)}`);
    return `<div class="rc-change" role="status" tabindex="-1"><h3>راجع التغييرات قبل التأكيد</h3>
      ${details.map(d=>`<p>${d}</p>`).join('')}<p>${old.total===plan.total?`<b>الإجمالي دون تغيير ${money(plan.total)}</b>`:`الإجمالي السابق ${money(old.total)}<br><b>الإجمالي الآن ${money(plan.total)}</b>`}</p>
      ${plan.missing.length?'':'<label><input type="checkbox" name="approved">أوافق على التغييرات والمبلغ الحالي</label>'}</div>`;
  }
  function amounts(bill){
    return `<div class="journey-price-breakdown checkout-summary__rows">
      <div class="journey-price-row"><span>إجمالي أسعار القطع</span><strong>${money(bill.subtotal)}</strong></div>
      <div class="journey-price-row"><span>رسوم التوصيل</span><strong>${money(bill.delivery)}</strong></div>
      <div class="journey-price-row journey-price-row--total"><span>الدفع عند الاستلام</span><strong>${money(bill.total)}</strong></div></div>`;
  }
  function summary(){
    const blocked=!plan.ok || offline() || plan.changed;
    return `<section class="checkout-summary">
      <div class="checkout-summary__head"><h2>ملخّص المبلغ</h2></div>
      ${amounts(plan)}
      <p class="checkout-summary__note">${icon('cash',18)}تُحصّل شركة التوصيل المبلغ عند الاستلام. يؤكّد كل تاجر توفّر حصّته أولًا.</p>
      ${changes()}${problem(warning || (offline()?'أنت دون اتصال. لم نرسل الطلب.':plan.missing.length?'':plan.reason))}
      <button type="button" class="checkout-primary" data-action="confirm" ${blocked?'disabled':''}>${icon('check',17)}أكّد الطلب</button>
      <button type="button" class="checkout-secondary" data-action="cart">تعديل السلة</button>
    </section>`;
  }
  const problem=message=>message?`<p class="co-alert" role="alert" tabindex="-1">${safe(message)}</p>`:'';
  function success(){
    const receiptTime=new Date(receipt.createdAt);
    return `<main class="checkout-confirmation" role="status">
      <section class="checkout-confirmation__hero"><span class="checkout-confirmation__mark">${icon('check',28)}</span>
      <div><h2>طلب رقم <bdi>${receipt.id}</bdi></h2><p><bdi dir="ltr">${receiptTime.toLocaleDateString('sv-SE')} · ${receiptTime.toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit'})}</bdi></p></div></section>
      <section class="checkout-summary"><h2>${safe(receipt.address.label)} · ${safe(receipt.address.area)}</h2>
      <p>${safe(receipt.address.governorate)} · ${safe(receipt.address.details)}</p>
      ${amounts(receipt)}
      <button type="button" class="checkout-primary" data-action="orders">متابعة الطلب</button>
      <button type="button" class="checkout-secondary" data-action="cart">العودة إلى السلة</button></section>
      </main>`;
  }
  function panel(){
    const [title,text,action,label]={
      pending:['لم يصل تأكيد الإرسال','تحقّق من نتيجة المحاولة السابقة. لن يُرسل طلب ثانٍ.','recover','التحقّق من نتيجة الطلب'],
      denied:['الطلب غير متاح','افتح المراجعة من حساب الزبون.','back','رجوع'],
      guest:['سجّل دخولك حتى تكمل','اختر عنوانك وراجع الطلب بعد تسجيل الدخول.','login','الدخول برقم الموبايل'],
      empty:['سلتك فارغة','لم تعد هناك قطع بانتظار التأكيد.','cart','العودة إلى السلة'],
      error:['تعذّر تحميل المراجعة','لم نغيّر حالة الطلب.','retry','إعادة المحاولة'],
      loading:['نحضّر مراجعة الطلب','جارٍ تحميل القطع والعنوان…'],
      'not-found':['لم نجد هذا الطلب','راجع سجلّك للتأكد من رقم الطلب وحالته.','orders','فتح طلباتي']
    }[state];
    return `<main class="checkout-state checkout-state--${state}"><span class="checkout-state__icon">${icon(state==='guest'?'user':state==='empty'?'cart':'alert',28)}</span>
      <h2>${title}</h2><p>${text}</p>${problem(warning || (state==='pending'&&offline()?'عُد إلى الاتصال للتحقّق من الطلب.':''))}
      ${action?`<button type="button" class="checkout-primary" data-action="${action}" ${action==='recover'&&offline()?'disabled':''}>${label}</button>`:''}</main>`;
  }
  function render(focus=false){
    let content;
    if(state==='success')content=success();
    else if(state==='default'||state==='address'){
      content=`<main class="checkout-main">${addressSection(!!selectedAddress)}
        ${state==='address'?`<button class="checkout-secondary" type="button" data-action="cart">العودة إلى السلة</button>`:reviewSection()+summary()}</main>`;
    }else content=panel();
    app.innerHTML=topbar()+content;
    if(focus){
      const target=app.querySelector('.rc-change,[role=alert],.checkout-state h2,.checkout-confirmation__hero');
      if(target){target.tabIndex=-1;target.focus({preventScroll:true});target.scrollIntoView({block:'center'});}
    }
  }
  function process(result){
    locked=false;
    if(result.ok && result.order){
      receipt=result.order;
      history.replaceState({},'',flow.url('pages/CUS-06-checkout/index.html',{state:'success',order:receipt.id,ref:receipt.token,mode:'customer',role:'customer'}));
      state='success';plan=receipt;warning='';pending='';render();app.scrollTop=0;
      const heading=app.querySelector('.checkout-confirmation__hero h2');
      heading.tabIndex=-1;heading.focus({preventScroll:true});
      return;
    }
    warning=result.reason || 'تعذّر التحقّق. حاول مجددًا.';
    if(result.pending){state='pending';pending=result.token;warning='';}
    else if(result.review){plan=result.review;if(plan.changed||plan.missing.length)warning='';selectedAddress=plan.address;state=selectedAddress?'default':'address';}
    render(true);
  }
  const cart=()=>flow.go('pages/CUS-05-cart/index.html',{role:'customer',mode:'customer',state:guest()?'guest':'default'});
  app.addEventListener('click',event=>{
    const control=event.target.closest('[data-action]');
    if(!control || locked || event.detail>1)return;
    const action=control.dataset.action;
    if(action==='back'){
      if(state==='denied'){if(history.length>1)history.back();return;}
      return cart();
    }
    if(action==='login')return flow.go('index.html',{persona:'guest',screen:'auth',frame:1,state:'phone',from:'checkout',mode:'customer',role:'customer'});
    if(!api.eligible() || !book.allowed()){refresh();render();return;}
    if(action==='retry'){history.replaceState({},'',flow.url('pages/CUS-06-checkout/index.html',{state:'default',role:'customer',mode:'customer'}));refresh();render();return;}
    if(action==='orders')return flow.go('pages/CUS-07-orders/index.html',{order:receipt?.id,from:receipt?'checkout':undefined,mode:'customer',role:'customer'});
    if(action==='cart'|| action==='fix-cart')return cart();
    if(action==='address')return flow.go('pages/SH-06-addresses/index.html',{state:'checkout',from:'CUS-06',returnTo:state==='address'?'address':undefined,role:'customer',mode:'customer'});
    if(action==='verify-fit'){
      const row=plan.groups.flatMap(g=>g.items).find(l=>l.id===Number(control.dataset.id));
      if(row)return flow.go('index.html',{screen:'detail',item:row.id,store:row.merchant,frame:1,from:'review',role:'customer',mode:'customer',scenario:flow.retailScenario || undefined});
    }
    if(action==='recover'&&pending && !offline()){locked=true;return process(api.recover(pending));}
    if(action!=='confirm'||state!=='default'||!plan.ok || offline())return;
    const shown=plan,approved=!!app.querySelector('[name=approved]')?.checked;
    if(shown.changed && !approved)return;
    listingInquiry.guard(shown.groups.flatMap(g=>g.items),()=>{
      if(locked || !api.eligible() || state!=='default')return;
      locked=true;
      process(api.confirm(shown,{approved,loseResponse:flow.retailScenario==='lost'}));
    });
  });
  app.addEventListener('change',event=>{
    if(event.target.name==='approved')app.querySelector('[data-action=confirm]').disabled=offline() || !event.target.checked || !plan.ok;
  });
  function sync(){
    if(locked)return;
    const prior=JSON.stringify([state,plan,pending,warning]);
    refresh();
    if(JSON.stringify([state,plan,pending,warning])!==prior)render(state==='default' && plan.changed);
  }
  window.addEventListener('pageshow',event=>{if(event.persisted)sync();});
  for(const name of ['offline','online'])window.addEventListener(name,()=>{refresh();render();});
  window.addEventListener('focus',sync);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)sync();});
  document.addEventListener('spary:rolechange',()=>{refresh();render();});
  retailDelivery.watch(sync);
  retailCatalog.watch(sync);
  refresh();render();
})();
