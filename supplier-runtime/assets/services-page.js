'use strict';

// Local directory only. A preview point never becomes a permission to share it.
window.serviceUI = (() => {
  const {types,areas,governorates}=serviceDirectory;
  const typeFor=value=>types.find(t=>t.id===value || t.label===value);
  const areaFor=(gov,value)=>areas.find(a=>a.gov===gov && [a.id,a.area,a.label].includes(value));
  let by='type', point=null, state='', denied=false;
  const one=(q,key)=>q.getAll(key).length===1?q.get(key):'';
  function init(q){
    const gov=one(q,'gov');
    if(governorates.includes(gov))S.gov=gov;
    if(S.page!=='services')return;
    S.serviceType=typeFor(one(q,'type'))?.label || '';
    S.svcArea=areaFor(S.gov,one(q,'area'))?.area || '';
    if(S.svcArea)by='area';
    const requested=one(q,'state');
    if(['loading','error','offline','empty'].includes(requested))state=requested;
    if(state==='loading')setTimeout(()=>{if(state==='loading'){state='';refresh();}},1800);
  }
  function query(){
    return {gov:S.gov,type:typeFor(S.serviceType)?.id,area:areaFor(S.gov,S.svcArea)?.id};
  }
  function start(value){
    S.serviceType=typeFor(value)?.label || '';
    S.svcArea='';by='type';state='';
    go('services');
  }
  function changeGovernorate(value){
    if(!governorates.includes(value))return;
    S.gov=value;point=null;S.svcArea='';
    closeSheet();repaint('location');
    toast('الخيارات حسب '+value);
  }
  // Straight-line distance to a sample area, never a promised travel time.
  function distance(origin,destination){
    const rad=Math.PI/180;
    const h=Math.sin((origin.lat-destination.lat)*rad/2)**2+
      Math.cos(origin.lat*rad)*Math.cos(destination.lat*rad)*Math.sin((origin.lng-destination.lng)*rad/2)**2;
    return 12742*Math.asin(Math.sqrt(h));
  }
  function read(){
    if(!navigator.onLine || state==='offline')return {status:'offline'};
    if(state==='error' || state==='loading')return {status:state};
    try{
      const listings=providerListings.visible().map(row=>{
        const area=areas.find(a=>a.label===row.area);
        if(!area || !typeFor(row.type))throw Error();
        return {id:'provider-'+row.id,name:row.title,type:row.type,gov:area.gov,area:area.area,
          image:row.image?.replace(/^\.\.\/\.\.\/assets\//,'assets/'),info:row.info,text:row.note,location:row.location};
      });
      const center=S.gov==='عمّان'?{lat:31.952,lng:35.928}:areas.find(a=>a.gov===S.gov);
      const origin=point || center;
      const all=state==='empty'?[]:[...SVCS,...listings].filter(row=>row.gov===S.gov).map(row=>({
        ...row,km:distance(origin,areaFor(row.gov,row.area))
      })).sort((a,b)=>a.km-b.km);
      const list=all.filter(row=>(!S.serviceType || S.serviceType===row.type) && (!S.svcArea || S.svcArea===row.area));
      return {all,list,status:'loaded'};
    }catch{return {status:'error'};}
  }
  function photo(row,detail=false){
    const src=row.photo?'assets/services/'+row.photo+'.webp':row.image;
    const fallback='<span class="svc-placeholder">صورة غير متاحة</span>';
    return src?`<img class="${detail?'svc-sheet-photo':'svc-thumb'}" src="${esc(src)}" alt="" loading="lazy">`:fallback;
  }
  document.addEventListener('error',event=>{
    if(!event.target.matches?.('img.svc-thumb,img.svc-sheet-photo'))return;
    event.target.outerHTML=photo({});
  },true);
  function card(row,i){
    const type=typeFor(row.type),name=esc(row.name),id=esc(row.id);
    const availability=typeof row.available==='boolean'?`<span class="svc-availability svc-availability--${row.available?'available':'unavailable'}">${row.available?'متاح الآن':'غير متاح حاليًا'}</span>`:'';
    return `<article class="svc-card" style="--i:${Math.min(i,5)}">
      <button type="button" class="svc-open" data-action="service" data-id="${id}" aria-label="${name}، ${esc(row.type)}، ${esc(row.area)}">
        <span class="svc-photo">${photo(row)}<i class="svc-badge">${serviceIcon(type.icon,15)}</i>
          ${point?`<span class="svc-km">${row.km<0.1?'نفس المنطقة':`<b class="num">${row.km.toFixed(1)}</b>كم`}</span>`:''}</span>
        <span class="svc-copy"><span class="svc-meta"><span class="svc-tag">${esc(type.short)}</span>${availability}</span>
          <b class="svc-name">${name}</b><span class="svc-desc">${esc(row.info)}</span>
          <span class="svc-place">${ic('pin',13)}${esc(row.area)} · ${esc(row.gov)}</span></span>
      </button>
      <div class="svc-acts">
        <button type="button" class="svc-call" data-action="svc-call" data-id="${id}" aria-label="اتصل بـ${name}">${ic('phone',16)}اتصال</button>
        <button type="button" class="svc-wapp" data-action="whatsapp" data-id="${id}" aria-label="راسل ${name} على واتساب">${WHATSAPP_ICON}واتساب</button>
        <button type="button" class="svc-loc" data-action="svc-map" data-id="${id}" aria-label="موقع ${name}">${ic('pin',16)}الموقع</button>
      </div></article>`;
  }
  function options(all,kind){
    const type=kind==='type';
    const rows=all.filter(row=>type?!S.svcArea || row.area===S.svcArea:!S.serviceType || row.type===S.serviceType);
    const counts=new Map();
    for(const row of rows)counts.set(row[kind],(counts.get(row[kind]) || 0)+1);
    const choices=type?types:areas.filter(area=>area.gov===S.gov);
    return [{value:'',title:type?'الكل':'كل المناطق',icon:type?'car':'pin',count:rows.length},
      ...choices.map(entry=>{
        const value=type?entry.label:entry.area;
        return {value,title:type?entry.short:entry.area,icon:entry.icon || 'pin',count:counts.get(value) || 0};
      })];
  }
  function filters(all){
    const current=by==='type'?S.serviceType:S.svcArea;
    if(current)requestAnimationFrame(()=>{
      const chip=document.querySelector('.svc-chips2 [aria-pressed=true]');
      if(!chip)return;
      const strip=chip.parentElement;
      const rail=strip.getBoundingClientRect(),box=chip.getBoundingClientRect();
      if(box.left<rail.left || box.right>rail.right)strip.scrollLeft+=(box.left+box.right-rail.left-rail.right)/2;
    });
    const action=by==='type'?'service-filter':'svc-area';
    const chips=options(all,by).filter(entry=>by==='area' || !entry.value || entry.value===current || all.some(row=>row.type===entry.value)).map(({value,title,icon,count})=>
      `<button type="button" data-action="${action}" data-value="${esc(value)}" aria-pressed="${current===value}">${serviceIcon(icon,15)}${esc(title)}<small class="num">${count}</small></button>`).join('');
    return `<div class="svc-seg" role="group" aria-label="فلترة حسب" data-by="${by}">
      <span class="svc-seg-ink" aria-hidden="true"></span>
      <button type="button" data-action="svc-by" data-value="type" aria-pressed="${by==='type'}">نوع الخدمة</button>
      <button type="button" data-action="svc-by" data-value="area" aria-pressed="${by==='area'}">المنطقة</button>
    </div><div class="svc-filter-row"><div class="svc-chips2">${chips}</div>
      ${by==='type'?`<button class="svc-types-open" type="button" data-action="svc-types" aria-label="كل الأنواع، ${types.length}">${ic('filter',18)}الأنواع</button>`:''}</div>`;
  }
  function statusPanel(status){
    if(status==='loading')return `<div role="status" class="svc-loading" aria-busy="true">جارٍ تحميل الإعلانات…<i></i><i></i><i></i></div>`;
    return `<div class="svc-none" role="alert">${ic('alert',24)}<b>${status==='offline'?'أنت بلا اتصال':'تعذّر تحميل دليل الخدمات'}</b>
      <p>اختياراتك محفوظة. أعد المحاولة لعرض النتائج.</p>
      <button type="button" class="secondary" data-action="svc-retry">إعادة المحاولة</button></div>`;
  }
  function render(){
    const {all,list,status}=read();
    const active=[S.serviceType,S.svcArea].filter(Boolean).map(esc).join(' · ');
    const sorted=point?'مسافات تقريبية من '+point.area+' إلى مناطق الخدمة':
      denied?'الموقع غير مستخدم. الترتيب حسب المحافظة المختارة.':'';
    return `${servicePageHero()}
      <div class="page-body svc-page2"><section class="svc-dir" aria-labelledby="svc-dir-title">
        <div class="svc-dir-head">
          <h2 id="svc-dir-title">إعلانات <em>${esc(S.gov)}</em>
            ${list?`<span class="svc-count" role="status"><b class="num">${list.length}</b></span>`:''}</h2>
          <button type="button" data-action="gps" aria-pressed="${!!point}">${ic('pin',15)}${point?'تغيير الموقع':'الأقرب إليّ'}</button>
        </div>
        ${sorted?`<p class="svc-order">${esc(sorted)}</p>`:''}
        ${active?`<div class="svc-applied"><strong>${active}</strong><button type="button" data-action="svc-reset">مسح الكل</button></div>`:''}
        ${status!=='loaded'?statusPanel(status):`${filters(all)}
          ${list.length?`<div class="svc-list">${list.map(card).join('')}</div>`:
            `<div class="svc-none" role="status">${ic('search',22)}<b>لا توجد إعلانات مطابقة</b>
              <p>${all.length?'جرّب منطقة أخرى أو غيّر نوع الخدمة.':'لا تتضمّن هذه المعاينة إعلانات مطابقة في المحافظة المختارة.'}</p>
              <button type="button" class="secondary" data-action="${all.length?'svc-reset':'location'}">${all.length?'اعرض كل المزوّدين':'غيّر المحافظة'}</button></div>`}`}
        <p class="svc-foot">${ic('info',16)}<span>تأكّد من التوافر واتفق مباشرة مع المزوّد. الخدمات إعلانات فقط، بلا حجز أو دفع داخل Spary.</span></p>
      </section></div>`;
  }
  function repaint(action,value){
    paint(true);
    const target=[...document.querySelectorAll('#screen [data-action]')].find(el=>el.dataset.action===action && (value===undefined || el.dataset.value===value));
    target?.focus({preventScroll:true});
  }
  function choosePoint(){
    sheet('الترتيب حسب الموقع',`<p>اختر موقعًا تجريبيًا في عمّان لفرز الإعلانات. لن يُرفق الموقع برسالة إلا إذا اخترت ذلك.</p>
      <div class="sheet-buttons">${['tabarbour','khalda'].map(id=>`<button type="button" class="secondary" data-action="svc-point" data-value="${id}">استخدام موقع في ${areaFor('عمّان',id).area}</button>`).join('')}
        <button type="button" class="secondary" data-action="svc-point" data-value="denied">رفض الموقع واختيار المحافظة</button></div>`);
  }
  function typeSheet(){
    const result=read();
    if(!result.all)return refresh();
    sheet('كل أنواع الخدمات',`<p>${[S.gov,S.svcArea].filter(Boolean).map(esc).join(' · ')}</p>
      <div class="svc-types-grid">${options(result.all,'type').slice(1).map(({value,icon,count})=>`
        <button type="button" data-action="service-filter" data-value="${esc(value)}" aria-pressed="${S.serviceType===value}">
          <span>${serviceIcon(icon,18)}</span><b>${esc(value)}</b><small>${count} إعلان</small></button>`).join('')}</div>`);
  }
  function contact(action,id,attachment=null){
    const row=read().list?.find(item=>String(item.id)===id);
    if(!row){refresh();toast('تعذّر عرض الإعلان. راجع القائمة الحالية.');return;}
    const name=row.name, location=[row.gov,row.area,row.location].filter(Boolean).map(esc).join(' · ');
    const summary=`<p>${esc(row.type)} · ${location}</p>`;
    const details=`<div class="sheet-buttons"><button class="primary" data-action="whatsapp" data-id="${esc(id)}">${WHATSAPP_ICON}تواصل عبر واتساب</button>
      <button class="secondary" data-action="svc-call" data-id="${esc(id)}">${ic('phone',17)}اتصال</button></div>`;
    if(action==='service')sheet(name,`<div class="svc-details">${photo(row,true)}${summary}<p><b>${esc(row.info)}</b></p><p>${esc(row.text || '')}</p>${details}</div>`);
    else if(action==='svc-map')sheet('موقع '+name,`<div class="svc-details"><p>${location}</p><div class="notice">${ic('pin',18)}هذه معاينة لموقع المزوّد. لن يُفتح تطبيق خارجي.</div></div>`);
    else if(action==='svc-call')sheet('اتصل بـ'+name,`<div class="svc-details">${summary}${row.phone?`<h3 dir="ltr">${esc(row.phone)}</h3>`:''}<p>معاينة فقط. لن يُجرى اتصال فعلي.</p></div>`);
    else{
      const sample=point || areaFor(row.gov,row.area);
      sheet('واتساب · '+name,`<div class="svc-details"><p>معاينة الرسالة</p>
        <div class="svc-message" aria-live="polite">مرحبًا، شاهدت إعلانكم على Spary. أحتاج خدمة ${esc(row.type)} في ${esc(S.gov)}. هل الخدمة متاحة؟
          ${attachment?`<br>موقعي التجريبي <bdi dir="ltr">https://maps.google.com/?q=${attachment.lat},${attachment.lng}</bdi>`:''}</div>
        <button class="secondary" type="button" data-action="svc-attach" data-id="${esc(id)}" data-value="${sample.id}" aria-pressed="${!!attachment}">${ic('pin',16)}${attachment?'إزالة رابط موقعي':point?'إرفاق رابط موقعي':'إرفاق موقع تجريبي في '+esc(sample.area)}</button>
        <p>لن تُرسل الرسالة أو تُفتح محادثة في هذه المعاينة.</p>
        <button type="button" class="primary" data-action="close-sheet">العودة للدليل</button></div>`);
    }
    const modal=document.querySelector('#sheet');
    modal.scrollTop=0;
    (modal.querySelector('[data-action=svc-attach]') || modal.querySelector('#sheet-close'))?.focus({preventScroll:true});
  }
  function action(act,b){
    if(act==='service-type'){start(b.dataset.value);return true;}
    if(S.page!=='services')return false;
    const value=b.dataset.value;
    if(act==='svc-by'){by=value;repaint(act,value);}
    else if(act==='service-filter' || act==='svc-area'){
      if(act==='service-filter'){S.serviceType=value;by='type';}else S.svcArea=value;
      if(document.querySelector('#sheet').open)closeSheet();
      repaint(act,value);
    }else if(act==='svc-types')typeSheet();
    else if(act==='svc-reset'){S.serviceType='';S.svcArea='';repaint('svc-by',by);}
    else if(act==='svc-retry'){state='';repaint('svc-by',by);}
    else if(act==='gps')choosePoint();
    else if(act==='svc-point'){
      denied=value==='denied';point=denied?null:areaFor('عمّان',value);
      if(point && S.gov!==point.gov){S.gov=point.gov;S.svcArea='';}
      closeSheet();repaint('gps');
      if(denied)document.querySelector('.service-page-location').click();
    }else if(act==='svc-attach')contact(act,b.dataset.id,b.getAttribute('aria-pressed')==='true'?null:areaFor(S.gov,value));
    else if(['service','whatsapp','svc-call','svc-map'].includes(act))contact(act,b.dataset.id);
    else return false;
    return true;
  }
  function refresh(){
    if(S.page!=='services')return;
    if(document.querySelector('#sheet[open] .svc-details,#sheet[open] .svc-types-grid'))closeSheet();
    paint(true);
  }
  window.addEventListener('pageshow',e=>{if(e.persisted)refresh();});
  window.addEventListener('provider-visibility-changed',refresh);
  document.addEventListener('spary:rolechange',()=>{point=null;denied=false;refresh();});
  window.addEventListener('offline',refresh);
  window.addEventListener('online',refresh);
  window.addEventListener('storage',e=>{if(!e.key || e.key.startsWith('spary-provider'))refresh();});
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh();});
  return {init,query,start,changeGovernorate,action,render};
})();
