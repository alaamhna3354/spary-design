'use strict';

// Local service preview. A saved edit is kept separate from the public revision.
window.providerListings = (() => {
  const title = 'ورشة الأمان لخدمات السيارات';
  const originals = [
    {id:'electric', title, type:'كهربائي سيارات', area:'عمّان · شارع الجامعة', image:'../../assets/services/electric.webp',
      info:'خدمة كهرباء سيارات وبطاريات داخل عمّان، مع إمكانية الوصول إلى موقع الزبون.',
      note:'نفحص العطل ونوضح الخطوة التالية قبل بدء العمل.', status:'published'},
    {id:'battery', title, type:'بطاريات وتشغيل على الطريق', area:'عمّان · الجبيهة', image:'../../assets/services/battery.webp',
      info:'خدمة بطاريات وتشغيل السيارة على الطريق في الجبيهة.', note:'', status:'hidden'}
  ];
  const params = () => new URLSearchParams(location.search);
  const roles = SparyRoleContext;
  const namespace = roles.namespace();
  const persona = params().get('persona') || (params().get('roles')==='multi'?'customer-merchant-provider':'customer-provider');
  const owner=persona+namespace;
  const application = !!document.querySelector('#provider-application-app');
  const privatePage = !!document.querySelector('#provider-space-app,#provider-listing-app');
  const unchanged = () => !roles.signedOut() && roles.resolve(persona)===persona && roles.namespace()===namespace &&
    !document.documentElement.hidden;
  function eligible() {
    const p=params();
    return unchanged() && roles.has(persona,'provider')
      && ['persona','mode','state','roles','plan','role','as','audience','graceDays'].every(field=>p.getAll(field).length<=1)
      && !['as','role','audience'].some(field=>p.has(field) && p.get(field)!=='provider')
      && (!p.has('mode') || ['provider','new','edit'].includes(p.get('mode')))
      && !['unauthorized','permission','guest','forbidden','pending','rejected','suspended','blocked','locked','denied'].includes(p.get('state'));
  }
  const planKey = account=>'spary-provider-plan-v1:'+account;
  const listingsKey = account=>'spary-provider-listings-v1:'+account;
  const publicKey = 'spary-provider-directory-v1:'+namespace;
  const applicationKey = 'spary-provider-application-v1:'+owner;
  const day = 86400000;
  function put(key,value) {
    try { sessionStorage.setItem(key,JSON.stringify(value)); }
    catch { throw Error('تعذّر الحفظ في هذا التبويب. تحقّق من مساحة التخزين والأذونات.'); }
  }
  function planData(account) {
    const row=JSON.parse(sessionStorage.getItem(planKey(account)));
    if (row!==null && (!Number.isSafeInteger(row.end) || !Number.isSafeInteger(row.graceDays) || row.graceDays<0))
      throw Error('تعذّر التحقق من الاشتراك.');
    return row;
  }
  let planTimer;
  function refreshAt(timestamp) {
    clearTimeout(planTimer);
    const delay=timestamp-Date.now();
    if (delay<=0) return;
    planTimer=setTimeout(()=>{
      if (timestamp>Date.now()) return refreshAt(timestamp);
      window.dispatchEvent(new Event('provider-visibility-changed'));
    },Math.min(delay+1,2147483647));
  }
  function describe(row) {
    const remaining = row.end-Date.now();
    const grace = remaining+row.graceDays*day;
    const state = remaining>3*day?'active':remaining>0?'ending':grace>0?'grace':'expired';
    const days = Math.max(0,Math.ceil((remaining>0?remaining:grace)/day));
    const label = {active:'مفعّل',ending:'ينتهي قريبًا',grace:'ضمن المهلة',expired:'منتهٍ'}[state];
    const note = state==='expired'?'انتهت المهلة. الظهور متوقف حتى التجديد.':
      state==='grace'?'الظهور مستمر خلال المهلة. الأيام المتبقية: '+days:'الأيام المتبقية للاشتراك: '+days;
    return {state,days,label,note,graceDays:row.graceDays};
  }
  // Apply a dated preview once, so history navigation cannot re-apply it after renewal.
  function plan() {
    if (!eligible() || !navigator.onLine || ['offline','error','loading'].includes(params().get('state')))
      throw Error('تعذّر التحقق من الاشتراك.');
    const url=new URL(location.href), q=url.searchParams;
    const sample=['expired','grace','ending'].find(value=>q.get('state')===value || q.get('plan')===value);
    const previous=planData(owner);
    const row=previous || {end:Date.now()+21*day,graceDays:5};
    if (q.has('graceDays') && /^\d+$/.test(q.get('graceDays')) && Number.isSafeInteger(Number(q.get('graceDays'))*day))
      row.graceDays=Number(q.get('graceDays'));
    if (sample) row.end=Date.now()+(sample==='ending'?3:sample==='grace'?0:-row.graceDays)*day;
    const status=describe(row).state;
    if (status!==row.lastState || sample || q.has('graceDays')) {
      if (status!==row.lastState && status!=='active') record(row,status);
      row.lastState=status;
      put(planKey(owner),row);
    }
    if (sample || q.has('graceDays')) {
      if (application && !q.has('from')) q.set('from','provider');
      if (q.get('state')===sample) q.delete('state');
      q.delete('plan');q.delete('graceDays');
      history.replaceState(history.state,'',url);
    }
    if (privatePage && sessionStorage.getItem(publicKey)!==persona) sessionStorage.setItem(publicKey,persona);
    refreshAt(status==='active'?row.end-3*day:status==='ending'?row.end:row.end+row.graceDays*day);
    return describe(row);
  }
  function record(row,kind) {
    row.events??=[];
    row.events.push({kind,at:Date.now(),id:crypto.randomUUID()});
  }
  function renew() {
    if (!application || !['ending','grace','expired'].includes(plan().state)) throw Error('راجع حالة الاشتراك أولًا.');
    const current=planData(owner);
    record(current,'renewed');
    put(planKey(owner),{...current,lastState:'active',end:Math.max(current.end,Date.now())+21*day});
  }
  function access(write=false) {
    const p=params();
    if (!privatePage || !eligible()) throw Error('مساحة مزوّد الخدمة غير متاحة لهذا الحساب.');
    if (['error','loading'].includes(p.get('state'))) throw Error('تعذّر تحميل إعلاناتك.');
    if (write && (!navigator.onLine || p.get('state')==='offline')) throw Error('لا يوجد اتصال. أعد المحاولة عند عودة الشبكة.');
    if (write && plan().state==='expired') throw Error('انتهت مهلة الظهور. راجع الاشتراك قبل المتابعة.');
    return listingsKey(owner);
  }
  const statuses=['draft','published','hidden'];
  const receiptKey='spary-provider-receipt:'+owner;
  const validImage = value => !value || /^(?:\.\.\/\.\.\/assets\/services\/[a-z0-9-]+\.webp|data:image\/(?:png|jpe?g|webp);base64,[a-zA-Z0-9+/=]+)$/.test(value);
  const valid = row => row && typeof row.id==='string' && /^(electric|battery|listing-[a-z0-9-]+)$/.test(row.id)
    && statuses.includes(row.status) && validImage(row.image)
    && (!row.edit || (row.edit.id===row.id && row.edit.status==='draft' && validImage(row.edit.image)));
  function load() {
    const storageKey=access();
    try {
      const raw=sessionStorage.getItem(storageKey);
      const rows=raw===null ? structuredClone(originals) : JSON.parse(raw);
      if (!Array.isArray(rows) || !rows.every(valid) || new Set(rows.map(row=>row.id)).size!==rows.length) throw Error();
      return rows;
    } catch { throw Error('تعذّر فتح الإعلانات المحفوظة في هذا التبويب.'); }
  }
  function write(rows) {
    const storageKey=access(true);
    try { sessionStorage.setItem(storageKey,JSON.stringify(rows)); }
    catch { throw Error('تعذّر الحفظ في هذا التبويب. تحقّق من مساحة التخزين والأذونات.'); }
  }
  const view = row => row ? {...(row.edit || row),originalStatus:row.status==='draft'?'':row.status} : null;
  const read = id => view(load().find(row=>row.id===id));
  const all = () => load().map(({edit,...row})=>({...row,hasDraft:!!edit}));
  function save(data) {
    const rows=load(), current=rows.find(row=>row.id===data.id);
    if (data.id && !current) throw Error('تعذّر العثور على الإعلان. ارجع إلى إعلاناتك.');
    const id=current?.id || 'listing-'+(crypto.randomUUID?.() || Date.now().toString(36));
    const {edit,originalStatus,hasDraft,...values}=data;
    const row={...values,id,title:values.title || title};
    if (!valid(row)) throw Error('تحقق من بيانات الإعلان والصورة قبل الحفظ.');
    if (!current) rows.unshift(row);
    else if (row.status==='draft' && current.status!=='draft') current.edit=row;
    else rows[rows.indexOf(current)]=row;
    write(rows);
    try { sessionStorage.setItem(receiptKey,JSON.stringify({id,status:row.status})); } catch {}
    return view(rows.find(item=>item.id===id));
  }
  function receipt(id) {
    try {
      const result=JSON.parse(sessionStorage.getItem(receiptKey));
      sessionStorage.removeItem(receiptKey);
      if (result?.id===id && read(id)?.status===result.status) return result.status==='draft'
        ? 'حُفظت المسودة في هذا التبويب.' : result.status==='hidden' ? 'حُفظت التعديلات وبقي الإعلان مخفيًا.' : 'حُفظ الإعلان وهو ظاهر في المعاينة.';
    } catch {}
    return '';
  }
  function toggle(id) {
    const rows=load(), row=rows.find(item=>item.id===id);
    if (!row || row.status==='draft') throw Error('لا يمكن تغيير ظهور هذا الإعلان.');
    row.status=row.status==='hidden'?'published':'hidden';
    write(rows);
    return {...row,hasDraft:!!row.edit};
  }
  function finish(id) {
    const p=params(), url=new URL('../PRO-02-provider-space/index.html',location.href);
    url.searchParams.set('persona',p.get('persona') || (p.get('roles')==='multi'?'customer-merchant-provider':'customer-provider'));
    url.searchParams.set('mode','provider');
    if (p.get('roles')==='multi') url.searchParams.set('roles','multi');
    if (p.get('embedded')==='1') url.searchParams.set('embedded','1');
    if (id) url.searchParams.set('listing',id);
    location.replace(url.href);
  }
  function profile() {
    if (!unchanged() || !(application || privatePage)) throw Error('راجع الحساب الحالي قبل المتابعة.');
    try {
      const row=JSON.parse(sessionStorage.getItem(applicationKey));
      if (row!==null && (!row.data || !validImage(row.data.image) || !['draft','submitted'].includes(row.status))) throw Error();
      return row;
    } catch { throw Error('تعذّر فتح بيانات النشاط المحفوظة.'); }
  }
  function saveProfile(data,status,step) {
    profile();
    if (!application || !validImage(data.image)) throw Error('تعذّر حفظ بيانات النشاط.');
    if (status==='submitted' && !navigator.onLine) throw Error('تعذّر الإرسال دون اتصال. يمكنك حفظ مسودة.');
    put(applicationKey,{data,status,step});
  }
  function visible() {
    try {
      if (roles.namespace()!==namespace) return [];
      const current=roles.resolve(params().get('persona'));
      const seller=roles.has(current,'provider')?current:sessionStorage.getItem(publicKey);
      if (!roles.has(seller,'provider')) return [];
      const account=seller+namespace;
      const row=planData(account);
      if (!row || describe(row).state==='expired') return [];
      refreshAt(row.end+row.graceDays*day);
      const raw=sessionStorage.getItem(listingsKey(account));
      const rows=raw===null?originals:JSON.parse(raw);
      return rows.filter(r=>valid(r) && r.status==='published' &&
        serviceDirectory.types.some(t=>t.label===r.type) && serviceDirectory.areas.some(a=>a.label===r.area))
        .map(({id,title,type,area,image,info,note,location})=>({id,title,type,area,image,info,note,location}));
    } catch { throw Error('تعذّر تحميل إعلانات الخدمات.'); }
  }
  async function photo(file) {
    if (!['image/jpeg','image/png','image/webp'].includes(file.type)) throw Error();
    const src = await new Promise((resolve,reject) => {
      const reader = new FileReader();
      reader.onerror = reject;
      reader.onload = () => resolve(reader.result);
      reader.readAsDataURL(file);
    });
    const img = new Image();
    img.src = src;
    await img.decode();
    return src;
  }
  if (application) return {profile,saveProfile,plan,renew,eligible,photo};
  if (!privatePage) return {visible};
  return {all,read,save,toggle,finish,eligible,receipt,plan,profile,photo};
})();
