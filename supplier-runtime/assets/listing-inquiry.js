'use strict';

// Local preview only. A reply belongs to one listing, store, buyer persona and vehicle.
window.listingInquiry = (() => {
  const key = 'spary-used-inquiries-v1'+(window.SparyRoleContext?.namespace()||'');
  const question = 'هل هذه القطعة متوافقة مع سيارتي؟';
  const answers = {yes:'نعم', no:'لا', unknown:'لا أعرف'};
  const text = value => String(value ?? '').replace(/[<>&"']/g, c=>({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;',"'":'&#39;'}[c]));
  const listing = id => L.find(item => item.id === Number(id?.id ?? id) && item.cond === 'used' && Object.hasOwn(TR,item.tr));
  const vehicle = car => {
    if (!car || !modelOf(car.mk,car.md) || !/^(19|20)\d{2}$/.test(car.yr)) return null;
    return {mk:car.mk, md:car.md, yr:String(car.yr), cc:/^[1-9]\d{2,4}$/.test(car.cc) ? String(car.cc) : ''};
  };
  const carName = car => text([makeOf(car.mk)?.name,modelOf(car.mk,car.md)?.name,car.yr].join(' ')) + (car.cc ? ' · <bdi dir="ltr">'+car.cc+'</bdi> سي سي' : '');
  function buyer() {
    if (typeof S==='undefined') {
      const params=new URLSearchParams(location.search);
      const persona=params.get('persona') || new URLSearchParams(location.hash.slice(1)).get('as') ||
        (params.get('account')==='dual'?'customer-merchant':'customer');
      return SparyRoleContext.has(persona,'customer') ? persona : '';
    }
    if (!S.logged) return '';
    const {persona,mode} = sparyReviewContext();
    if (persona === 'guest') return 'customer';
    return mode === 'customer' && SparyRoleContext.has(persona,'customer') ? persona : '';
  }
  function seller() {
    const {persona,mode} = sparyReviewContext();
    const ids = previewParams.getAll('merchant');
    if (S.page !== 'merchant-parts' || !S.logged || !S.store || persona !== 'customer-merchant' ||
        mode !== 'merchant' || S.merchantPartsState !== 'default' || ids.length !== 1 || !Object.hasOwn(TR,ids[0])) return '';
    return ids[0];
  }
  const same = (a,b) => a && b && a.mk===b.mk && a.md===b.md && a.yr===b.yr && a.cc===b.cc;
  function read() {
    try {
      const rows=JSON.parse(sessionStorage.getItem(key) || '[]');
      if (Array.isArray(rows) && rows.every(row => row?.id && listing(row.item)?.tr === row.store &&
          same(row.car,vehicle(row.car)) && SparyRoleContext.has(row.buyer,'customer') &&
          (row.answer === '' || Object.hasOwn(answers,row.answer)))) return rows;
    } catch {}
    throw Error('تعذّر فتح الاستفسارات المحفوظة في هذا التبويب.');
  }
  function save(rows) {
    if (!navigator.onLine) throw Error('لا يوجد اتصال. لم يُحفظ التغيير.');
    try { sessionStorage.setItem(key,JSON.stringify(rows)); }
    catch { throw Error('تعذّر الحفظ في هذا التبويب. تحقّق من مساحة التخزين والأذونات.'); }
    window.dispatchEvent(new CustomEvent('spary:inquiries'));
  }
  const currentCar = item => vehicle(buyerAssistantCar(item));
  function find(rows,item,car) {
    const account=buyer();
    return rows.find(row=>row.item===item.id && row.store===item.tr && row.buyer===account && same(row.car,car));
  }
  function render(value) {
    const item=listing(value);
    if (!item || (S.logged && !buyer())) return '';
    let car = buyer() ? currentCar(item) : null, entry, body;
    try { if (car) entry=find(read(),item,car); }
    catch (error) { body='<p role="alert">'+text(error.message)+'</p>'; }
    const button = (attr,label) => '<button type="button" '+attr+'>'+label+'</button>';
    const selected = car ? '<p class="inquiry-car">'+carName(car)+'</p>' : '';
    if (!body && entry) {
      const note = {yes:'أجاب التاجر بأن القطعة متوافقة مع السيارة المحدّدة.',
        no:'قال التاجر إن القطعة لا تناسب هذه السيارة. يمكنك الشراء بعد مراجعة التحذير.',
        unknown:'لا يستطيع التاجر تأكيد التوافق. يمكنك متابعة الشراء.'};
      body=entry.answer
        ? '<p class="inquiry-response">جواب التاجر <strong>'+answers[entry.answer]+'</strong></p><p>'+note[entry.answer]+'</p>'
        : '<p><strong>بانتظار جواب التاجر</strong></p><p>مهلة الرد ساعة عمل. يمكنك الشراء الآن، وغياب الرد لا يؤكد التوافق.</p>';
    } else if (!body) {
      body= !S.logged ? button('data-inquiry-login','سجّل الدخول لسؤال التاجر')
        : !car ? button('data-inquiry-car','اختر سيارتك')
        : button('data-inquiry-ask','اسأل التاجر')+button('data-inquiry-car','تغيير السيارة');
      body='<div class="inquiry-actions">'+body+'</div><p>السؤال اختياري ولا يلزم انتظار الرد للشراء.</p>';
    }
    return `<section class="listing-inquiry" data-inquiry-status="${entry?.answer || (entry?'pending':'ready')}" tabindex="-1" aria-label="توافق القطعة المستعملة">
      <h3>${question}</h3>${selected}${body}</section>`;
  }
  function previewStores() {
    try { return [...new Set(read().filter(row=>!row.answer).map(row=>row.store))].map(id=>({id,name:TR[id].name})); }
    catch { return []; }
  }
  function merchant() {
    const store=seller();
    if (!store) return '';
    let rows;
    try { rows=read().filter(row=>row.store===store && !row.answer); }
    catch(error) { return '<section class="listing-inquiry" role="alert">'+text(error.message)+'</section>'; }
    if (!rows.length) return '<section class="listing-inquiry"><h2>'+text(TR[store].name)+'</h2><p>لا توجد استفسارات بانتظار جوابك.</p></section>';
    return `<section class="inquiry-list"><h2>${text(TR[store].name)}</h2>${rows.map(row=>{
      const item=listing(row.item);
      return `<article class="listing-inquiry" data-inquiry-id="${text(row.id)}">
        <p class="inquiry-article">استفسار توافق · قطعة مستعملة</p>
        <h3>${text(nm(item.n).name)} · ${text(item.brand)}</h3>
        <p class="inquiry-car">${carName(row.car)}</p>
        <p>${question}</p><p>اختر جوابًا واحدًا لإنهاء الاستفسار.</p>
        <div class="inquiry-actions">${Object.entries(answers).map(([value,label])=>`<button type="button" data-inquiry-answer="${value}">${label}</button>`).join('')}</div>
      </article>`;
    }).join('')}</section>`;
  }
  // Remember which question belongs to an item already placed in this buyer's basket.
  // Cart pages never infer fitment or identity from another account's last inquiry.
  function bindBasket(rows, item, car) {
    const account=buyer();
    let changed=false;
    for (const row of rows) {
      if (row.item!==item.id || row.buyer!==account) continue;
      const matches=!!same(row.car,car);
      if (!!row.inBasket!==matches) { row.inBasket=matches; changed=true; }
    }
    return changed;
  }
  function added(value) {
    const item=listing(value);
    if (!item || !buyer()) return;
    try {
      const rows=read();
      if (bindBasket(rows,item,currentCar(item))) save(rows);
    } catch(error) { toast(error.message); }
  }
  const needsApproval=row=>row?.answer==='no' && row.accepted!==true;
  function blocked(value) {
    const item=listing(value);
    if (!item || !buyer()) return false;
    try { return needsApproval(find(read(),item,currentCar(item))); }
    catch { return false; }
  }
  function warning(entry,proceed,inBasket) {
    const item=listing(entry.item);
    const title='القطعة غير متوافقة';
    const body=`<div class="listing-inquiry inquiry-warning">
     <h3>${text(nm(item.n).name)} · ${text(TR[entry.store].name)}</h3><p class="inquiry-car">${carName(entry.car)}</p>
     <p>أجاب التاجر بأن هذه القطعة لا تناسب سيارتك. إذا تابعت، فقد لا تتمكّن من استخدامها.</p>
     <p>موافقتك لا تغيّر حقوقك الأخرى.</p>
     <button type="button" data-inquiry-cancel>رجوع</button>
     <button type="button" data-inquiry-accept>فهمت التحذير وأوافق على ${inBasket?'المتابعة':'الإضافة'}</button>
    </div>`;
    let dialog;
    if (typeof sheet==='function') {
      sheet(title,body);
      dialog=document.querySelector('#sheet');
    } else {
      dialog=document.createElement('dialog');
      dialog.className='inquiry-dialog';
      dialog.setAttribute('aria-label',title);
      dialog.innerHTML='<h2>'+title+'</h2>'+body;
      document.body.append(dialog);
      dialog.addEventListener('close',()=>dialog.remove(),{once:true});
      dialog.showModal();
    }
    const panel=dialog.querySelector('.inquiry-warning');
    const cancel=panel.querySelector('[data-inquiry-cancel]');
    cancel.addEventListener('click',()=>dialog.close(),{once:true});
    panel.querySelector('[data-inquiry-accept]').addEventListener('click',()=>{
      try {
        const rows=read();
        const fresh=rows.find(row=>row.id===entry.id && row.buyer===buyer() && row.item===item.id && same(row.car,entry.car));
        if (!dialog.open || !needsApproval(fresh) || (!inBasket && !same(entry.car,currentCar(item)))) return dialog.close();
        fresh.accepted=true;
        save(rows);
      } catch(error) {
        let alert=panel.querySelector('[role=alert]');
        if (!alert) { alert=document.createElement('p'); alert.setAttribute('role','alert'); panel.append(alert); }
        alert.textContent=error.message;
        return;
      }
      dialog.close();
      proceed();
    });
    cancel.focus();
  }
  function confirm(value,proceed) {
    const item=listing(value);
    if (!item || !blocked(item)) return;
    warning(find(read(),item,currentCar(item)),proceed,false);
  }
  function guard(items,proceed) {
    const account=buyer();
    if (!account) return proceed();
    const ids=items.map(item=>item.id ?? item);
    let pending;
    try { pending=read().find(row=>row.buyer===account && row.inBasket && ids.includes(row.item) && needsApproval(row)); }
    catch (error) {
      const target=document.querySelector('#checkout-app,#cart-app');
      if (!target) return toast(error.message);
      if (!target.querySelector('.inquiry-read-error')) {
        const alert=document.createElement('p');
        alert.className='inquiry-read-error';alert.setAttribute('role','alert');alert.textContent=error.message;
        target.prepend(alert);
      }
      return;
    }
    if (!pending) return proceed();
    warning(pending,()=>{if(account===buyer())guard(items,proceed);},true);
  }
  function refresh() {
    if (typeof S==='undefined') return;
    const box=document.querySelector('[data-inquiry-status]');
    if (S.page==='detail' && box) box.outerHTML=render(S.item);
    else if (S.page==='merchant-parts' && seller()) paint(true);
  }
  document.addEventListener('click',event=>{
    const button=event.target.closest('[data-inquiry-login],[data-inquiry-car],[data-inquiry-ask],[data-inquiry-answer]');
    if (!button) return;
    const box=button.closest('.listing-inquiry');
    try {
      if (button.hasAttribute('data-inquiry-answer')) {
        const rows=read(), answer=button.dataset.inquiryAnswer;
        const row=rows.find(r=>r.id===box.dataset.inquiryId && r.store===seller());
        if (!row || row.answer || !Object.hasOwn(answers,answer)) return refresh();
        row.answer=answer;
        save(rows);
        box.innerHTML='<p role="status">تمّ الردّ بـ«'+answers[answer]+'». انتهى الاستفسار.</p>';
        return;
      }
      const item=listing(S.item);
      if (!item || S.page!=='detail') return;
      if (!S.logged) return login('detail');
      const account=buyer();
      if (!account) return;
      if (button.hasAttribute('data-inquiry-car')) return openMyCar();
      const car=currentCar(item);
      if (!car) return refresh();
      const rows=read();
      if (!find(rows,item,car)) {
        rows.push({id:crypto.randomUUID?.() || String(Date.now()),item:item.id,store:item.tr,buyer:account,car,answer:''});
        if (S.cart.includes(item.id)) bindBasket(rows,item,car);
        save(rows);
      }
      refresh();
      document.querySelector('[data-inquiry-status]')?.focus({preventScroll:true});
    } catch(error) {
      let alert=box.querySelector('[role=alert]');
      if (!alert) { alert=document.createElement('p'); alert.setAttribute('role','alert'); box.append(alert); }
      alert.textContent=error.message;
    }
  });
  window.addEventListener('pageshow',event=>{if(event.persisted)refresh();});
  window.addEventListener('storage',event=>{if(event.key===key)refresh();});
  return {render, merchant, blocked, confirm, added, guard, previewStores};
})();
