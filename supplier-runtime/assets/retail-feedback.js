// Local preview only. A score belongs to one order, one shop and one direction.
window.retailFeedback=(()=>{
  'use strict';
  const p=new URLSearchParams(location.search);
  const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const prefix='spary-feedback-v1:'+(window.SparyRoleContext?.namespace()||'');
  const disconnected=()=>!navigator.onLine || p.get('state')==='offline';
  function load(key,initial){
    try{return JSON.parse(sessionStorage.getItem(prefix+key) || 'null') || initial;}
    catch{throw Error('تعذّر فتح المتابعة في هذا التبويب. حاول مجددًا.');}
  }
  function save(key,value){
    if(disconnected())throw Error('أنت دون اتصال. لم يُحفظ التغيير.');
    try{sessionStorage.setItem(prefix+key,JSON.stringify(value));}
    catch{throw Error('تعذّر الحفظ في هذا التبويب. تحقّق من مساحة التخزين.');}
  }
  function verify(shown){
    if(!shown || !window.retailOrders?.eligible())throw Error('افتح الطلب من حسابك.');
    const current=shown.example?retailResponse.sample(shown.example):retailResponse.get(shown.id,shown.token);
    if(!current || current.token!==shown.token || current.id!==shown.id)throw Error('هذا الطلب غير متاح في حسابك.');
    return current;
  }
  const customerKey=o=>`customer:${SparyShopping.retailScope()}:${o.token}`;
  function summary(shown){
    const o=verify(shown);
    const data=load(customerKey(o),{ratings:{},tickets:[]});
    if(!data.ratings || !Array.isArray(data.tickets))throw Error('تعذّر قراءة متابعات الطلب.');
    return data;
  }
  const canRate=(o,tr)=>!!(o.customerCanRate && o.deliveredAt && o.lines.some(l=>
    l.merchant===tr && l.qty>0 && l.status==='confirmed'));
  const checkStars=n=>{
    if(!Number.isInteger(n) || n<1 || n>5)throw Error('اختر عدد النجوم أولًا.');
  };
  function rateShop(shown,tr,stars){
    const o=verify(shown);
    if(!canRate(o,tr))throw Error('التقييم متاح بعد تسليم القطع من هذا المتجر فقط.');
    checkStars(stars);
    const data=summary(o);
    if(data.ratings[tr])throw Error('سبق أن قيّمت هذا المتجر في الطلب.');
    data.ratings[tr]={stars,at:new Date().toISOString()};
    save(customerKey(o),data);
  }
  const reasons={
    warranty:'مشكلة في الكفالة',
    'return':'متابعة الإرجاع أو ردّ المبلغ',
    'item-issue':'مشكلة في القطعة أو الطلب',
    experience:'تجربة التعامل مع المتجر',
    'not-resolved':'مشكلة أخرى'
  };
  function submit(shown,{tr,lineId,reason,text,id}){
    const o=verify(shown);
    if(!o.lines.some(l=>l.merchant===tr && (!lineId || l.lineId===lineId)))throw Error('تحقّق من القطعة والمتجر في هذا الطلب.');
    if(!Object.hasOwn(reasons,reason))throw Error('اختر سبب الشكوى.');
    if(!id)throw Error('أعد فتح نموذج الشكوى.');
    const data=summary(o);
    const prior=data.tickets.find(t=>t.id===id);
    if(prior)return prior;
    const ticket={id,tr,lineId,reason,text:text.trim(),at:new Date().toISOString(),status:'submitted'};
    data.tickets.unshift(ticket);
    save(customerKey(o),data);
    return ticket;
  }
  function reply(shown,id,missing){
    const o=verify(shown),data=summary(o),t=data.tickets.find(item=>item.id===id);
    if(!t)throw Error('تعذّر العثور على البلاغ في طلبك.');
    t.status='responded';
    t.respondedAt ||= new Date().toISOString();
    t.response ||= `اطّلعنا على بلاغك بشأن ${reasons[t.reason]}. سنراجع تفاصيل الطلب مع المتجر. لا تحتاج إلى تقديم بلاغ آخر للموضوع نفسه.`;
    t.readError=!!missing;
    save(customerKey(o),data);
  }
  const stars=n=>`<div class="rf-stars" role="group" aria-label="تقييم من خمس نجوم">
    ${[1,2,3,4,5].map(i=>`<button type="button" data-rating="${i}" aria-label="${i} من 5" aria-pressed="${i===n}" class="${i<=n?'is-chosen':''}">${ic('star',24)}</button>`).join('')}
    </div><output class="rf-value" aria-live="polite">${n?`تقييمك ${n} من 5`:'لم تختر عدد النجوم بعد'}</output>`;
  function setStars(area,n){
    area.querySelectorAll('[data-rating]').forEach(button=>{
      const value=Number(button.dataset.rating);
      button.setAttribute('aria-pressed',String(value===n));
      button.classList.toggle('is-chosen',value<=n);
    });
    area.querySelector('.rf-value').textContent=`تقييمك ${n} من 5`;
    area.querySelector('[data-action=submit-rating]').disabled=disconnected() || !n;
  }
  const buyerKey=part=>`merchant:${part.tr}:${part.token}`;
  function merchantPart(shown){
    if(!shown?.merchantCanRate || window.retailResponse?.merchant()!==shown.tr)return null;
    return retailResponse.queue().find(part=>part.token===shown.token && part.id===shown.id && part.tr===shown.tr &&
      part.merchantCanRate && part.state==='done' && part.items.some(i=>i.qty>0));
  }
  function buyerRated(part){
    if(!part?.merchantCanRate || window.retailResponse?.merchant()!==part.tr)return null;
    try{return load(buyerKey(part),null)?.stars || 0;}catch{return null;}
  }
  function rateBuyer(shown){
    if(document.querySelector('.rf-dialog'))return;
    const part=merchantPart(shown);
    if(!part)return;
    const dialog=document.createElement('dialog');
    const prior=buyerRated(part);
    let value=0;
    dialog.className='rf-dialog';dialog.setAttribute('aria-labelledby','rf-title');dialog.dir='rtl';
    dialog.innerHTML=`<h2 id="rf-title">تقييم الزبون</h2>
      <p>${esc(part.who)} · طلب ${part.id}</p><small>${esc(part.name)} · ${part.deliveryStage==='refused'?'رفض الاستلام':'تمّ التسليم'}</small>
      ${prior?`<p>تمّ التقييم · ${prior} من 5</p>`:`<p>قيّم تجربة الاستلام والالتزام بالموعد.</p>
        ${stars(0)}<p class="rf-warning" role="alert" hidden></p>
        <button type="button" class="rf-submit" data-action="submit-rating" disabled>نشر التقييم</button>`}
      <button type="button" class="rf-back" data-action="rating-back">${prior?'إغلاق':'رجوع'}</button>`;
    function close(){dialog.close();}
    const sync=()=>{
      if(!merchantPart(part))return close();
      const button=dialog.querySelector('[data-action=submit-rating]');
      if(button)button.disabled=!value || disconnected();
    };
    document.addEventListener('spary:rolechange',close);
    document.addEventListener('spary:retail-merchant-refresh',close);
    window.addEventListener('online',sync);window.addEventListener('offline',sync);
    dialog.addEventListener('close',()=>{
      document.removeEventListener('spary:rolechange',close);
      document.removeEventListener('spary:retail-merchant-refresh',close);
      window.removeEventListener('online',sync);window.removeEventListener('offline',sync);
      dialog.remove();
    });
    dialog.addEventListener('click',e=>{
      const button=e.target.closest('button');
      if(!button)return;
      e.stopPropagation();
      if(button.dataset.rating){value=Number(button.dataset.rating);return setStars(dialog,value);}
      if(button.dataset.action==='rating-back')return close();
      if(button.dataset.action!=='submit-rating')return;
      try{
        const current=merchantPart(part);
        if(!current)throw Error('تغيّرت أهلية التقييم. افتح الطلب مجددًا.');
        checkStars(value);
        if(load(buyerKey(current),null))throw Error('سبق تقييم الزبون لهذا الطلب.');
        save(buyerKey(current),{stars:value,at:new Date().toISOString()});
        close();
        document.dispatchEvent(new CustomEvent('spary:retail-merchant-refresh'));
      }catch(error){
        const warning=dialog.querySelector('.rf-warning');
        warning.textContent=error.message;warning.hidden=false;
      }
    });
    document.body.append(dialog);dialog.showModal();
  }
  return {summary,rateShop,canRate,reasons,submit,reply,stars,setStars,rateBuyer,buyerRated};
})();
