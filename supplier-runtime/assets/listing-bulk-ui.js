'use strict';

// One catalogue selection per modal. Rows retain their listing IDs and the
// original filters remain untouched behind the modal.
window.listingBulkUI = (() => {
  const samples = {large:'كتالوج كبير',category:'فئات التصفّح',limit:'حدّ النشر',partial:'إعادة المحاولة',drop:'شرائح الكمية'};
  const param = new URLSearchParams(location.search).get('bulk');
  const sample = Object.hasOwn(samples,param) ? param : '';
  const status = {published:'منشورة', hidden:'مخفية', draft:'مسوّدة', inactive:'غير فعّالة'};
  const labels = {price:'تعديل السعر',hide:'إخفاء',show:'إعادة نشر',primary:'الفئة الرئيسية',add:'إضافة فئة',remove:'إزالة فئة',undo:'استعادة الأسعار'};
  const groupNames = {eligible:'ستتغيّر',excluded:'مستبعدة',success:'تمّ التعديل',failed:'تعثّر'};
  const pageSize = 20;
  const safe = value => String(value ?? '').replace(/[&<>"']/g, ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
  const text = value => safe(value).replace(/\d{4}(?:–|-)\d{4}/g,'<bdi dir="ltr">$&</bdi>');
  const money = value => `<bdi dir="ltr">${Number(value).toFixed(3)}</bdi> د.أ`;
  const count = value => `<bdi dir="ltr">${value}</bdi>`;
  const asPercent = value => String(value).trim().replace(/[٠-٩۰-۹]/g,d=>d.charCodeAt(0)&15).replace(/[٫،,]/g,'.');
  const glyph = name => {
    const paths = {
      select:'M9 4H5a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h13a2 2 0 0 0 2-2v-7M8 11l4 4L22 4',
      close:'M6 6l12 12M18 6L6 18',back:'M5 12h14m-6-6 6 6-6 6',
      undo:'M4 11l5-5m-5 5 5 5M4 11h10a6 6 0 0 1 6 6',
      price:'M5 19L19 5M8 6a2 2 0 1 1-4 0 2 2 0 0 1 4 0M20 18a2 2 0 1 1-4 0 2 2 0 0 1 4 0',
      hide:'M3 3l18 18M10 5a12 12 0 0 1 12 7l-2 3M5 6a13 13 0 0 0-3 6c3 6 9 9 16 5',
      show:'M2 12Q12-2 22 12Q12 26 2 12ZM15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0',
      primary:'M12 2l3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z',
      add:'M4 12h16M12 4v16',remove:'M4 12h16',ok:'M4 12l5 5L20 6'
    };
    return `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths[name]}"/></svg>`;
  };
  const button = (action,caption,attr='',cls='') => `<button type="button" class="${cls}" data-bulk="${action}" ${attr}>${caption}</button>`;
  const option = (field,key,title,value) => button(field,title,`data-value="${key}" aria-pressed="${key===value}"`);
  const lock = row => row.priceLocked ? '<span class="lb-lock">السعر مقفل</span>' : '';
  const rowTitle = row => `<span class="lb-name"><b>${safe(row.name || 'قطعة دون اسم')}</b>${row.oem ? `<bdi dir="ltr">${safe(row.oem)}</bdi>` : ''}</span>`;
  const trigger = role => `<button type="button" class="lb-entry" data-bulk="open" data-role="${role}" aria-haspopup="dialog">${glyph('select')}${sample?'فتح المثال':'تحديد'}</button>`;
  const roles = {};
  function register(role,context) {
    roles[role] = context;
    if (sample) window.addEventListener('load',()=>{
      const opener = document.querySelector(`[data-bulk=open][data-role=${role}]`);
      if (opener) open(role,opener);
    },{once:true});
  }
  document.addEventListener('click',event=>{
    const trigger = event.target.closest('[data-bulk=open]');
    if (trigger) open(trigger.dataset.role,trigger);
  });
  function open(role,opener) {
    const owner = roles[role];
    if (!owner || !owner.allowed() || document.querySelector('.lb-modal')) return;
    const modal = document.createElement('dialog');
    modal.className='lb-modal';
    modal.dir='rtl';
    modal.setAttribute('aria-labelledby','lb-title');
    document.body.append(modal);
    const q=selector=>modal.querySelector(selector);
    const data=window.listingBulk;
    const sourceIds=sample ? null : owner.ids();
    const scopeText=sample ? 'مثال مستقل · '+samples[sample] : owner.scope();
    let rows=[], selected=new Set(), capacity=new Set();
    let step='select', group='', pages={}, chosen='', direction='up', percent='', priceScope='base';
    let starts=new Set(), category='', replacement='', review=null, result=null;
    let attempt=null;
    let dirty=false, busy=false, ack=false, returnTo='', error='', savedTop=0;
    function close() {
      if (busy) return;
      modal.close();
      modal.remove();
      window.visualViewport?.removeEventListener('resize',fitKeyboard);
      if (dirty && !sample) owner.refresh();
      const target=opener.isConnected ? opener : document.querySelector(`[data-bulk=open][data-role=${role}]`);
      target?.focus({preventScroll:true});
      target?.scrollIntoView({block:'nearest',behavior:'instant'});
    }
    const load = () => {
      const source=data.rows(role);
      const map=new Map(source.map(row=>[row.id,row]));
      rows=sourceIds ? sourceIds.map(id=>map.get(id)).filter(Boolean) : source;
    };
    const fail = message => {
      const box=q('[data-error]');
      box.textContent=message;
      box.hidden=false;
      box.focus({preventScroll:true});
      box.scrollIntoView({block:'center'});
    };
    function paginate(list,key,card) {
      if (!list.length) return '<p class="lb-help">لا توجد قطع ضمن هذا الاختيار.</p>';
      const length=Math.ceil(list.length/pageSize);
      const index=Math.min(pages[key]||0,length-1);
      const start=index*pageSize;
      const page=list.slice(start,start+pageSize);
      return `<div class="lb-rows">${page.map(card).join('')}</div>${length>1?`
        <div class="lb-nav" data-list="${key}">
          ${button('prev','السابق',index?'':'disabled')}
          <label><span>الدفعة</span><select data-bulk="page" aria-label="انتقل إلى دفعة">${Array.from({length},(_,i)=>`<option value="${i+1}" ${index===i?'selected':''}>${i+1} من ${length}</option>`).join('')}</select></label>
          ${button('more','التالية',index+1===length?'disabled':'')}
        </div>`:''}`;
    }
    function choice(row,limited=false) {
      const set=limited?capacity:selected;
      const price=row.price>0?money(row.price):'دون سعر';
      const categories=(row.categories || []).map(key=>listingIdentity.categories[key]).filter(Boolean);
      return `<label class="lb-choice">
        <input type="checkbox" data-bulk="${limited?'capacity':'row'}" value="${row.id}" ${set.has(row.id)?'checked':''}>
        <span>${rowTitle(row)}
          ${row.fit || row.brand ? `<small>${text([row.brand,row.fit].filter(Boolean).join(' · '))}</small>` : ''}
          <span class="lb-meta"><span>${status[row.status] || safe(row.status)}</span><b>${price}</b>${lock(row)}</span>
          ${limited ? changes(row) : categories.length ? `<small>${safe(categories.join(' · '))}</small>` : ''}
        </span>
      </label>`;
    }
    const counts=()=>`<span>المحدّد <b data-selected>${count(selected.size)}</b></span>
      <span>غير المحدّد <b data-unselected>${count(rows.length-selected.size)}</b></span>`;
    function selection() {
      let undoable=0;
      try { undoable=data.canUndo(role); } catch {}
      return `<div class="lb-scope">${safe(scopeText)}</div>
        <div class="lb-select-head">
          ${button('all',glyph('select')+' تحديد الكل '+count(rows.length),rows.length?'':'disabled','lb-all')}
          ${button('clear','مسح التحديد',selected.size?'':'disabled')}
        </div>
        <div aria-live="polite" class="lb-counts">${counts()}</div>
        ${rows.length>pageSize?`<p class="lb-help">نعرض ${pageSize} قطعة في كل دفعة. تحديد الكل يشمل النتائج في جميع الدفعات.</p>`:''}
        ${undoable ? button('undo',glyph('undo')+' التراجع عن آخر تعديل للأسعار','','lb-undo') : ''}
        ${paginate(rows,'select',row=>choice(row))}`;
    }
    const categorySelect=(name,title,value,exclude='')=>`<label class="lb-field"><span>${title}</span>
      <select name="${name}"><option value="">${name==='replacement'?'استثناء القطع التي تعتمدها':'اختر الفئة'}</option>
      ${Object.entries(listingIdentity.categories).filter(([key])=>key!==exclude).map(([key,label])=>`<option value="${key}" ${key===value?'selected':''}>${safe(label)}</option>`).join('')}</select></label>`;
    function categoryFields() {
      const needsReplacement=chosen==='remove' && category && rows.some(row=>selected.has(row.id) && row.category===category);
      return `${categorySelect('category',chosen==='primary'?'الفئة الرئيسية':'فئة التصفّح',category)}
        ${needsReplacement?`<p class="lb-help">هذه الفئة رئيسية لبعض القطع. اختر بديلًا لتشملها الإزالة، أو تابع من دونها.</p>
          ${categorySelect('replacement','الفئة الرئيسية البديلة',replacement,category)}`:''}
        <p class="lb-help">يتغيّر تصفّح الإعلان فقط. يبقى نوع القطعة وصلاحية الاطلاع على أسعار الجملة كما هما.</p>`;
    }
    function pricingFields() {
      const supplier=role==='supplier';
      const thresholds = supplier ? [...new Set(rows.filter(row=>selected.has(row.id)).flatMap(row=>(row.tiers||[]).slice(1).map(t=>t.min)))].sort((a,b)=>a-b) : [];
      return `<div class="lb-options" aria-label="اتجاه التعديل">${option('direction','up','زيادة',direction)}${option('direction','down','خفض',direction)}</div>
        <label class="lb-field"><span>نسبة ${direction==='up'?'الزيادة':'الخفض'} %</span>
          <input name="percent" dir="ltr" inputmode="decimal" autocomplete="off" value="${safe(percent)}" placeholder="5"></label>
        ${supplier?`<h3>الأسعار التي ستتغيّر</h3>
          <div class="lb-scopes">${option('scope','base','الأساسي فقط',priceScope)}${option('scope','all','الأساسي وجميع الشرائح',priceScope)}
          ${option('scope','some','شرائح إضافية محدّدة',priceScope)}</div>
          ${priceScope==='some'?`<p class="lb-help">اختر بداية شريحة أو أكثر. لا تُنشأ شرائح جديدة ولا يتغيّر الأساسي.</p>
          <div class="lb-starts">${thresholds.map(n=>`<label><input type="checkbox" name="start" value="${n}" ${starts.has(n)?'checked':''}><span>من ${count(n)}</span></label>`).join('')||'لا توجد شرائح إضافية لهذه القطع.'}</div>`:''}` : ''}
        <p class="lb-help">تُستبعد الأسعار المقفلة بعرض سارٍ. يطبّق التعديل على الأسعار العادية فقط، ويمكنك مراجعة كل فرق قبل التأكيد.</p>`;
    }
    function setup() {
      const choices=Object.keys(labels).filter(key=>key!=='undo');
      return `<div class="lb-scope">${count(selected.size)} من ${count(rows.length)} · ${safe(scopeText)}</div>
        <h3>اختر إجراءً واحدًا</h3>
        <div class="lb-actions">${choices.map(key=>option('action',key,glyph(key)+labels[key],chosen)).join('')}</div>
        ${chosen ? `<section class="lb-settings"><h3>${labels[chosen]}</h3>${chosen==='price'?pricingFields():chosen==='hide'?
          '<p>ستختفي القطع المنشورة من نتائج المشترين، وتبقى بياناتها في كتالوجك.</p>':chosen==='show'?
          '<p>سيُعاد إظهار القطع المخفية فقط. تبقى المسودات والقطع غير الفعّالة بحالتها.</p>':categoryFields()}</section>` : ''}`;
    }
    function action() {
      if (chosen==='price') {
        const raw=asPercent(percent);
        if (!/^\d+(?:\.\d{1,3})?$/.test(raw) || !Number.isFinite(+raw) || +raw<=0 || direction==='down' && +raw>=100)
          throw Error('أدخل نسبة موجبة حتى ثلاث خانات عشرية. يجب أن يكون الخفض أقل من 100%.');
        if (priceScope==='some' && !starts.size) throw Error('اختر بداية شريحة واحدة على الأقل.');
        return {type:'price',percent:(direction==='down'?-1:1)*Number(raw),scope:priceScope,starts:[...starts]};
      }
      if (['primary','add','remove'].includes(chosen) && !category) throw Error('اختر الفئة قبل المراجعة.');
      return {type:chosen,category,replacement:chosen==='remove'?replacement:''};
    }

    const changes=row=>`<span class="lb-change"><span>قبل</span><b>${text(row.before || '—')}</b><span>بعد</span><b>${text(row.after || '—')}</b></span>`;
    const limited=()=>review?.action.type==='show' && Number.isInteger(review.limit) && review.eligible.length>review.limit;
    const countToApply=()=>limited()?capacity.size:review.eligible.length;
    const needsAck=()=>!!review?.drops?.length;
    function canApply() {
      return !busy && countToApply()>0 && (!limited() || countToApply()<=review.limit) && (!needsAck() || ack);
    }
    function dropNotice() {
      if (!needsAck()) return '';
      return `<aside class="lb-warning">
        <h3>ينخفض الإجمالي عند زيادة الكمية</h3>
        ${paginate(review.drops,'drops',d=>`<div class="lb-drop">
          ${rowTitle(d)}<div>عند ${count(d.min-1)}<b>${money(d.before)}</b></div>
          <div>عند ${count(d.min)}<b>${money(d.after)}</b></div>
          <div>الفرق <b>${money(d.difference)} أقل</b></div>
        </div>`)}
        <label class="lb-ack"><input name="acknowledge" type="checkbox" ${ack?'checked':''}>راجعت انخفاض الإجمالي وأوافق عليه</label>
      </aside>`;
    }
    function displayRow(row) {
      if (group==='eligible' && limited()) return choice(row,true);
      const source=rows.find(r=>r.id===row.id);
      return `<article class="lb-item">
        ${rowTitle({...source,...row})}
        ${row.reason ? `<span class="lb-reason">${safe(row.reason)}</span>` : changes(row)}
      </article>`;
    }
    function reviewLabel() {
      const a=review.action;
      if (a.type==='price'){
        const detail=role==='merchant'?'السعر الأساسي':a.scope==='base'?'الأساسي فقط':a.scope==='all'?'الأساسي وجميع الشرائح':'بدايات الشرائح '+a.starts.map(count).join('، ');
        return `${a.percent>0?'زيادة':'خفض'} <bdi dir="ltr">${Math.abs(a.percent)}%</bdi> · ${detail}`;
      }
      if (a.category) return `${labels[a.type]} · ${safe(listingIdentity.categories[a.category])}${a.replacement?' · البديلة '+safe(listingIdentity.categories[a.replacement]):''}`;
      return labels[a.type];
    }
    function report() {
      const final=step==='result', source=final?result:review;
      const groups=final?['success','failed','excluded']:['eligible','excluded'];
      const undo=review.action.type==='undo';
      const resultTitle=final?(result.failed.length?'تحتاج بعض القطع إلى إعادة المحاولة':result.success.length?(undo?'استعدت الأسعار السابقة':'اكتمل التعديل'):'لم تتغيّر أي قطعة'):'';
      const left=limited()?review.eligible.length-capacity.size:0;
      const summary=final ? `<div class="lb-result"><h3>${resultTitle}</h3><span>تغيّرت ${count(result.success.length)} · مستبعدة ${count(result.excluded.length)} · تعثّر ${count(result.failed.length)}</span>
        ${left?`<div>لم تختر نشر ${count(left)} من القطع المؤهّلة، فبقيت مخفية.</div>`:''}</div>` :
        `<p class="lb-help">${undo?'تعود كل قطعة إلى سعرها المحفوظ ما لم تتغيّر لاحقًا أو يُقفل سعرها.':'راجع ما سيتغيّر قبل التأكيد.'}</p>
        ${limited()?`<div class="lb-warning"><h3>${review.limit ? 'المتاح للنشر '+count(review.limit) : 'لا توجد شواغر للنشر'}</h3>
        ${review.limit?`<span>اختر بالاسم ما تريد نشره من أصل ${count(review.eligible.length)}.</span><b data-capacity aria-live="polite">اخترت ${count(capacity.size)} من ${count(review.limit)}</b>`:''}</div>` : ''}
        ${dropNotice()}`;
      return `<div class="lb-scope">${reviewLabel()}</div>${summary}
        ${final && !undo && review.action.type==='price' && result.success.length ? button('undo',glyph('undo')+' مراجعة استعادة الأسعار','','lb-undo') : ''}
        <div class="lb-groups">${groups.map(key=>button('group',`${key==='eligible' && limited()?'مؤهّلة':groupNames[key]} <b>${count(source[key].length)}</b>`,`data-value="${key}" aria-pressed="${group===key}" ${source[key].length?'':'disabled'}`)).join('')}</div>
        ${!final && !review.eligible.length ? '<p class="lb-help">لا توجد قطع مؤهّلة لهذا الإجراء. راجع الأسباب أو ارجع لتغيير الاختيار.</p>':''}
        ${paginate(source[group],group,displayRow)}`;
    }
    function footer() {
      if (step==='select') return button('next','التالي · '+count(selected.size),selected.size?'':'disabled','lb-main')+button('close','إلغاء');
      if (step==='action') return button('preview','مراجعة التعديل',chosen?'':'disabled','lb-main')+button('back','رجوع');
      if (step==='review') return button('apply',(review.action.type==='undo'?'استعادة':'تطبيق على')+' '+count(countToApply()),canApply()?'':'disabled','lb-main')+button('back','رجوع');
      if (step==='result') return (result.failed.length ? button('retry','إعادة المحاولة ('+count(result.failed.length)+')','','lb-main') : '')+button('done','العودة للكتالوج','',result.failed.length?'':'lb-main');
      return button('close','العودة للكتالوج','','lb-main');
    }
    function draw(selector='',keep=false) {
      const title={select:'تحديد القطع',action:'التعديل الجماعي',review:'مراجعة التغييرات',result:'نتيجة التعديل',error:'تعذّر عرض القطع'}[step];
      const old=keep ? q('.lb-body')?.scrollTop || 0 : 0;
      const content=step==='select'?selection():step==='action'?setup():step==='error'?safe(error):report();
      modal.innerHTML=`<div class="lb-shell" data-step="${step}">
        <header class="lb-header"><div><small>${sample?'مثال مستقل · ':''}${role==='supplier'?'كتالوج المورّد':'قطع متجري'}</small>
        <h2 tabindex="-1" id="lb-title">${title}</h2></div>${button('close',glyph('close'),'aria-label="إغلاق"')}</header>
        <div class="lb-body">${content}<div class="lb-warning" tabindex="-1" data-error hidden role="alert"></div></div>
        <footer>${footer()}</footer>
      </div>`;
      q('.lb-body').scrollTop=old;
      if(step==='review')refreshApply();
      const target=selector && q(selector);
      (target || q('#lb-title')).focus({preventScroll:true});
      if (target) target.scrollIntoView({block:'nearest'});
    }
    function startReview(undo=false) {
      review=undo?data.previewUndo(role):data.preview(role,[...selected],action());
      returnTo=step;
      step='review';
      group=review.eligible.length?'eligible':'excluded';
      capacity.clear();
      ack=false;
      pages.eligible=pages.excluded=pages.drops=0;
      draw();
    }
    function apply(retry=false) {
      if (busy || !retry && !canApply()) return;
      busy=true;
      try {
        const plan=!retry && limited()?data.preview(role,[...capacity],review.action):review;
        if (!retry && limited()) {
          const approved=new Map(review.eligible.map(row=>[row.id,JSON.stringify(row)]));
          if (plan.tenant!==review.tenant || plan.eligible.length!==capacity.size ||
              plan.eligible.some(row=>approved.get(row.id)!==JSON.stringify(row)) ||
              Number.isInteger(plan.limit) && plan.limit<capacity.size)
            throw Error('تغيّرت القطع أو الشواغر. ارجع إلى الإجراء وراجع الاختيارات مجددًا.');
        }
        attempt=retry?data.retry(attempt):data.apply(plan,ack);
        result=limited()?{...attempt,excluded:[...attempt.excluded,...review.excluded]}:attempt;
        dirty=dirty || !!result.success.length;
        step='result';
        group=result.failed.length?'failed':result.success.length?'success':'excluded';
        pages.success=pages.excluded=pages.failed=0;
        draw();
      } finally { busy=false; }
    }
    function back() {
      if (busy) return;
      if (step==='select' || step==='result' || step==='error') return close();
      if (step==='action') {
        step='select';
        draw();
        q('.lb-body').scrollTop=savedTop;
        return;
      }
      step=returnTo;
      if (step==='result') {
        group=result.failed.length?'failed':result.success.length?'success':'excluded';
        review=priorReview;
      }
      draw();
    }
    function refreshCounts() {
      q('.lb-counts').innerHTML=counts();
      q('[data-bulk=clear]').disabled=!selected.size;
      q('[data-bulk=next]').disabled=!selected.size;
      q('[data-bulk=next]').innerHTML='التالي · '+count(selected.size);
    }
    function refreshApply() {
      const applyButton=q('[data-bulk=apply]');
      applyButton.disabled=!canApply();
      applyButton.innerHTML=(review.action.type==='undo'?'استعادة':'تطبيق على')+' '+count(countToApply());
      if (limited()) {
        if (q('[data-capacity]')) q('[data-capacity]').innerHTML='اخترت '+count(capacity.size)+' من '+count(review.limit);
        modal.querySelectorAll('[data-bulk=capacity]').forEach(input=>input.disabled=!input.checked && capacity.size>=review.limit);
      }
    }
    function paginateTo(key,index) {
      pages[key]=index;
      draw('',true);
      const target=q(key==='drops'?'.lb-drop':'.lb-body > .lb-rows > :first-child');
      if (target) {
        target.setAttribute('tabindex','-1');
        (target.querySelector('input:not(:disabled)')||target).focus({preventScroll:true});
        target.scrollIntoView({block:'start'});
      }
      if(step==='review')refreshApply();
    }
    let priorReview=null;
    modal.addEventListener('cancel',event=>{event.preventDefault();back();});
    modal.addEventListener('input',event=>{
      if (event.target.name==='percent') percent=event.target.value;
      q('[data-error]').hidden=true;
    });
    modal.addEventListener('change',event=>{
      const el=event.target, key=el.dataset.bulk;
      if (key==='row' || key==='capacity' || el.name==='start') {
        const set=key==='row'?selected:key==='capacity'?capacity:starts;
        if(el.checked) set.add(Number(el.value)); else set.delete(Number(el.value));
        if (key==='row') refreshCounts();
        if (key==='capacity') refreshApply();
      } else if (el.name==='category') {
        category=el.value;replacement='';draw('[name=category]',true);
      } else if (el.name==='replacement') replacement=el.value;
      else if (el.name==='acknowledge') { ack=el.checked;refreshApply(); }
      else if (key==='page') paginateTo(el.closest('.lb-nav').dataset.list,Number(el.value)-1);
    });
    modal.addEventListener('click',event=>{
      const control=event.target.closest('button[data-bulk]');
      if (!control || control.disabled || busy) return;
      const {bulk,value}=control.dataset;
      q('[data-error]').hidden=true;
      try {
        if (!owner.allowed()) return close();
        switch(bulk) {
          case 'close':case 'done':return close();
          case 'back':return back();
          case 'all':case 'clear':
            selected=new Set(bulk==='all'?rows.map(row=>row.id):[]);
            modal.querySelectorAll('[data-bulk=row]').forEach(input=>input.checked=selected.has(Number(input.value)));
            refreshCounts();return;
          case 'next':
            savedTop=q('.lb-body').scrollTop;
            const available=new Set(rows.filter(row=>selected.has(row.id)).flatMap(row=>(row.tiers||[]).slice(1).map(t=>t.min)));
            starts=new Set([...starts].filter(min=>available.has(min)));
            if (chosen==='remove' && !rows.some(row=>selected.has(row.id) && row.category===category)) replacement='';
            step='action';draw();return;
          case 'action':
            if (chosen!==value) {chosen=value;category='';replacement='';}
            break;
          case 'direction': direction=value;break;
          case 'scope':priceScope=value;break;
          case 'group':group=value;break;
          case 'more':case 'prev': {
            const key=control.closest('.lb-nav').dataset.list;
            return paginateTo(key,(pages[key]||0)+(bulk==='more'?1:-1));
          }
          case 'preview':return startReview();
          case 'apply':return apply();
          case 'retry':return apply(true);
          case 'undo':priorReview=review;return startReview(true);
          default:return;
        }
        draw(`[data-bulk="${bulk}"][data-value="${value}"]`,true);
        if (step==='review') refreshApply();
      } catch (failure) { fail(failure.message); }
    });
    try { load(); }
    catch (failure) { error=failure.message;step='error'; }
    function fitKeyboard() {
      const view=window.visualViewport;
      if (!view || view.scale!==1) return;
      const reduced=view.height+40<window.innerHeight;
      modal.style.maxHeight=reduced?view.height+'px':'';
      modal.style.marginTop=reduced?view.offsetTop+'px':'';
      if (reduced && modal.contains(document.activeElement)) document.activeElement.scrollIntoView({block:'nearest'});
    }
    modal.showModal();
    window.visualViewport?.addEventListener('resize',fitKeyboard);
    fitKeyboard();
    draw();
  }
  return {register,trigger};
})();
