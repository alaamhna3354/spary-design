'use strict';

// Preview-only data for MER-04 and MER-05. Never mutate the customer catalogue.
// One atomic session write keeps the previous revision on quota failures.
window.merchantListings = (() => {
  const videoFiles = new Map();
  const failure = 'تعذّر الحفظ في هذا التبويب. تحقّق من مساحة التخزين وأذونات المتصفح ثم أعد المحاولة.';
  function key() {
    if (typeof S==='undefined' || !S.store || !S.logged || S.merchantPartsState === 'permission') return null;
    const persona = window.sparyReviewContext?.().persona || 'guest';
    const direct = persona === 'guest' && merchantSurfacePreview;
    if (!direct && !['customer-merchant','customer-merchant-supplier','customer-merchant-provider','customer-merchant-supplier-provider'].includes(persona)) return null;
    if (!['merchant-parts','merchant-part-editor','merchant-name-request'].includes(S.page)) return null;
    return 'spary-merchant-listings-v1:' + (direct ? 'merchant-preview' : persona) + (window.SparyRoleContext?.namespace() || '');
  }
  function records(storageKey) {
    if (!storageKey) return [];
    try {
      const raw = sessionStorage.getItem(storageKey);
      const data = raw === null ? [] : JSON.parse(raw);
      if (Array.isArray(data) && data.every(item => Number.isSafeInteger(item.id) && item.draft &&
        ['published','hidden','draft'].includes(item.status))) return data;
    } catch {}
    throw Error('تعذّر فتح قطعك المحلية. تحقق من أذونات التخزين وأعد المحاولة.');
  }
  function write(storageKey, rows) {
    if (!storageKey || key() !== storageKey) throw Error('افتح حساب المتجر نفسه لإكمال الحفظ.');
    try { sessionStorage.setItem(storageKey, JSON.stringify(rows)); }
    catch { throw Error(failure); }
  }
  function read(id) {
    const row = records(key()).find(r => r.id === Number(id));
    if (!row) {
      const labels=browse(id), base=shared(id);
      if (!labels || !base) return null;
      const part=L.find(item=>item.id===base.id && item.tr===base.tr);
      return {id:base.id,status:base.status,draft:{...merchantEditorDefault('edit',part),...labels,price:String(base.price)},tab:'details'};
    }
    const clip = videoFiles.get(row.videoKey);
    if (clip && !listingMedia.fileFor(clip.url)) clip.url = listingMedia.attach(clip.file);
    row.draft.video = clip?.url || '';
    row.videoExpired = !!row.videoKey && !clip;
    return row;
  }


  // Only these catalogue records have an exact storefront/listing match in both previews.
  // Share price and visibility, never a draft, contact details or a buyer account key.
  const sharedIds = [1,9,14,12,18,20];
  const initialStatus = {12:'hidden',18:'draft',20:'inactive'};
  const publicKey = 'spary-merchant-public-v1:nash';
  const isShared = id => sharedIds.includes(Number(id));
  const parts = sharedIds.map(id=>L.find(row=>row.id===id && row.tr==='nash'))
    .filter(Boolean).map(row=>({id:row.id,tr:row.tr,price:row.price,status:initialStatus[row.id] || 'published'}));
  function shared(id) {
    const base=parts.find(row=>row.id===Number(id));
    if (!base) return null;
    try {
      const state=JSON.parse(sessionStorage.getItem(publicKey) || '{}')[base.id];
      if (!state || base.status==='inactive') return {...base};
      if (['published','hidden'].includes(state.status) && Number.isFinite(state.price) && state.price>0)
        return {...base,status:state.status,price:state.price};
    } catch {}
    return {...base,status:'hidden'};
  }
  function published(tr) {
    if (tr!=='nash') return [];
    const result=sharedIds.map(shared).filter(row=>row?.status==='published');
    const query=new URLSearchParams(location.search);
    const merchantPage=location.pathname.includes('/MER-10-offers/');
    if (!merchantPage && !['merchant-parts','merchant-part-editor'].includes(query.get('screen'))) return result;
    const role=query.get('persona');
    const merchantKey=merchantPage ? 'spary-merchant-listings-v1:'+(['customer-merchant','customer-merchant-supplier','customer-merchant-provider','customer-merchant-supplier-provider'].includes(role) ? role : 'merchant-preview')+(window.SparyRoleContext?.namespace() || '') : key();
    try {
      for (const row of records(merchantKey)) {
        if (isShared(row.id) || row.status!=='published') continue;
        const d=row.draft;
        const name=(typeof listingIdentity==='undefined'? nm(d.name) : listingIdentity.byId(d.name))?.name;
        if (!name || !(Number(d.price)>0)) continue;
        result.push({id:row.id,tr,status:'published',price:Number(d.price),name,oem:d.oem || d.sellerCode || '',
          fit:d.universal ? 'قطعة عامة' : [carName(d.mk,d.md),d.years].filter(Boolean).join(' ')});
      }
    } catch {}
    return result;
  }
  function lock(id) {
    if (!id || !window.retailOffers) return null;
    const offer=retailOffers.locked?.(Number(id),'nash') || retailOffers.read(Number(id),'nash');
    return offer && (!offer.status || offer.status==='active') ? offer : null;
  }
  function commit(storageKey,rows,id,status,price) {
    if (!isShared(id) || status==='draft') return write(storageKey,rows);
    let previous;
    try {
      previous=sessionStorage.getItem(publicKey);
      const values=JSON.parse(previous || '{}');
      values[id]={status,price:Number(price),revision:crypto.randomUUID()};
      sessionStorage.setItem(publicKey,JSON.stringify(values));
    } catch { throw Error(failure); }
    try { write(storageKey,rows); }
    catch (error) {
      if (previous===null) sessionStorage.removeItem(publicKey);
      else sessionStorage.setItem(publicKey,previous);
      throw error;
    }
  }

  async function preview(url) {
    if (!url.startsWith('blob:')) return url;
    const file = listingMedia.fileFor(url);
    if (!file) throw Error('تعذّر استعادة صورة. أعد اختيارها ثم احفظ القطعة.');
    // Only a preview is needed when reopening the listing in this tab.
    if (file.size > 360000) {
      const image = new Image();
      image.src = url;
      await image.decode();
      const scale = Math.min(1, 1080 / Math.max(image.naturalWidth, image.naturalHeight));
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
      canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
      canvas.getContext('2d').drawImage(image,0,0,canvas.width,canvas.height);
      const small = canvas.toDataURL('image/webp',0.8);
      if (small.startsWith('data:image/webp;')) return small;
    }
    return new Promise((resolve,reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = () => reject(Error('تعذّر فتح الصورة. اخترها مجددًا.'));
      reader.readAsDataURL(file);
    });
  }
  const pending = new WeakMap();
  const savedIds = new WeakMap();
  async function save(input) {
    if (pending.has(input.draft)) return pending.get(input.draft);
    const previous = savedIds.get(input.draft);
    const task = persist({...input, id:input.id || (previous?.key === key() ? previous.id : 0)});
    pending.set(input.draft, task);
    try {
      const result = await task;
      savedIds.set(input.draft,{id:result.id,key:key()});
      return result;
    }
    finally { pending.delete(input.draft); }
  }
  async function persist({id, draft, status, tab, query, category, manualOnly}) {
    const storageKey = key();
    if (!storageKey) throw Error('الحفظ متاح للتاجر من محرّر القطعة.');
    const copy = structuredClone(draft);
    const video = listingMedia.fileFor(copy.video);
    copy.video = '';
    try { copy.photos = await Promise.all((copy.photos || []).map(preview)); }
    catch { throw Error('تعذّر حفظ الصور في المعاينة. راجع الملفات وأعد المحاولة.'); }
    const rows = records(storageKey);
    const source = rows.find(r => r.id === Number(id)) || MERCHANT_PARTS.find(r => r.id === Number(id));
    if (id && !source) throw Error('لم تعد هذه القطعة متاحة. ارجع إلى قطع متجري.');
    const sourceId = source?.sourceId || (source?.status !== 'draft' ? source?.id : null);
    const locked=lock(sourceId);
    if (locked && Number(copy.price)!==Number(locked.original)) throw Error('السعر مقفل أثناء العرض. أوقف العرض أو انتظر انتهاءه.');
    if (status==='published' && (!/^\d+(?:\.\d{1,3})?$/.test(copy.price) || !(Number(copy.price)>0)))
      throw Error('أدخل سعرًا موجبًا حتى ثلاث خانات عشرية.');
    const original=parts.find(row=>row.id===(sourceId || id));
    if (original) {
      const base=L.find(row=>row.id===original.id && row.tr===original.tr);
      if (original.status==='inactive') throw Error('لا يمكن نشر قطعة غير فعّالة.');
      if (copy.name!==base.n || copy.oem!==base.oem || copy.reference!==listingIdentity.fromPart(base).key)
        throw Error('تغيّرت هوية القطعة. ابدأ إعلانًا جديدًا لإبقاء السعر والعرض مع الصنف الأصلي.');
    }
    // A draft may already contain a private proposal from before the lock.
    // Updating its description must not erase that proposal or publish it.
    if (locked && status==='draft' && source?.status==='draft' && source.sourceId && source.draft?.price) {
      copy.price=source.draft.price;
    }
    const branch = sourceId && status === 'draft';
    const existing = sourceId && rows.find(r => r.sourceId === sourceId && r.status === 'draft');
    if (existing && existing.id !== source.id) throw Error('توجد مسودة تعديل لهذه القطعة. افتحها من المسودات حتى لا تفقد التعديلات.');
    const nextId = Math.max(Date.now(),...rows.map(r => r.id)) + 1;
    const target = branch ? existing?.id || nextId : sourceId || source?.id || nextId;
    const edit = status === 'draft';
    const row = { id:target, sourceId:branch ? sourceId : null, draft:copy, status,
      tab, query:edit ? query : '', category:edit ? category : '', manualOnly:edit && !!manualOnly,
      videoKey:video ? crypto.randomUUID() : '', updated: new Date().toISOString() };
    const replaced = r => r.id === target || (!edit && source?.id === r.id);
    commit(storageKey,[row, ...rows.filter(r => !replaced(r))],row.id,status,copy.price);
    for (const old of rows.filter(replaced)) videoFiles.delete(old.videoKey);
    if (video) videoFiles.set(row.videoKey, {file:video, url:draft.video});
    return read(target);
  }

  function toggle(id) {
    const storageKey = key();
    const query=new URLSearchParams(location.search);
    if (!storageKey || S.page!=='merchant-parts' || !navigator.onLine ||
        ['offline','unauthorized','error','loading'].includes(S.merchantPartsState) ||
        (query.has('merchant') && (query.get('merchant')!=='nash' || query.getAll('merchant').length!==1)))
      throw Error('تغيير الظهور يحتاج اتصالًا وحساب المتجر نفسه.');
    const rows = records(storageKey);
    const row = rows.find(r => r.id === Number(id));
    const base=shared(id);
    if (base && !['published','hidden'].includes(base.status))
      throw Error('راجع حالة القطعة وأهليتها قبل النشر.');
    if (!row && base) {
      const status=base.status==='published'?'hidden':'published';
      commit(storageKey,rows,base.id,status,base.price);
      return {status};
    }
    if (!row) return null;
    if (!['published','hidden'].includes(row.status)) throw Error('أكمل المسودة قبل نشرها.');
    row.status = (base?.status || row.status) === 'published' ? 'hidden' : 'published';
    row.updated = new Date().toISOString();
    row.revision=crypto.randomUUID();
    commit(storageKey,[row, ...rows.filter(item => item !== row)],row.id,row.status,base?.price || row.draft.price);
    return {status:row.status};
  }
  function reveal(id) {
    if (S.page !== 'merchant-parts') return;
    if (S.merchantPartsState !== 'offline') S.merchantPartsState = 'default';
    if (!merchantPartsFiltered().some(row => row.id === id)) {
      S.merchantPartsFilter = 'all';
      if (!merchantPartsFiltered().some(row => row.id === id)) S.merchantPartsQuery = '';
    }
    paint(true);
    requestAnimationFrame(() => {
      const entry = document.querySelector(`.merchant-part-card button[data-id="${Number(id)}"]`);
      entry?.focus({preventScroll:true});
      entry?.scrollIntoView({block:'center',behavior:'instant'});
    });
  }
  // Keep a category-only change on an untouched example private. Its original
  // media and identity still come from the catalogue, not a second listing.
  const categoryKey = storageKey=>storageKey+':browsing';
  function browse(id) {
    const storageKey=key();
    if (!storageKey) return null;
    const row=records(storageKey).find(item=>item.id===Number(id));
    if (row) return {primaryCategory:row.draft.primaryCategory,extraCategories:row.draft.extraCategories || []};
    return JSON.parse(sessionStorage.getItem(categoryKey(storageKey)) || '{}')[id] || null;
  }
  function bulkSource() {
    const storageKey=key();
    if (!storageKey || S.page!=='merchant-parts' || ['offline','permission','unauthorized','error','loading'].includes(S.merchantPartsState))
      throw Error('التعديل متاح من قائمة قطع التاجر فقط.');
    const local=records(storageKey), byId=new Map(local.map(r=>[r.id,r]));
    const publishedRows=JSON.parse(sessionStorage.getItem(publicKey) || '{}');
    const browsing=JSON.parse(sessionStorage.getItem(categoryKey(storageKey)) || '{}');
    const ids=new Set([...byId.keys(),...sharedIds]);
    const rows=Array.from(ids,id=>{
      const base=shared(id), part=base && L.find(p=>p.id===id && p.tr===base.tr);
      const saved=byId.get(id), d=saved?.draft || browsing[id] || {};
      const type=d.name || part?.n;
      const name=listingIdentity.byId(type)?.name || saved?.query || 'قطعة دون اسم';
      const price=base?.price ?? Number(d.price);
      const status=base?.status || saved?.status;
      return {id,name,type,status,price,revision:base?publishedRows[id]?.revision:saved?.revision || saved?.updated,
        oem:d.oem || d.sellerCode || part?.oem || '',brand:d.brand || part?.brand || '',
        fit:saved ? listingFitment.summary(d) : part?.cars || '',priceLocked:!!lock(id),
        category:d.primaryCategory,extra:d.extraCategories};
    });
    return {tenant:storageKey,rows,prepare(changes) {
      if (key()!==storageKey) throw Error('تغيّر حساب التاجر.');
      let localChanged=false, publicChanged=false, categoriesChanged=false;
      for (const {id,next,field,revision} of changes) {
        const saved=byId.get(id);
        if (isShared(id)) {
          publishedRows[id]={price:next.price,status:next.status,revision};
          publicChanged=true;
        }
        if (saved) {
          saved.revision=revision;
          saved.updated=new Date().toISOString();
          localChanged=true;
        }
        if (field==='category') {
          const labels={primaryCategory:next.category,extraCategories:next.categories.filter(c=>c!==next.category)};
          if (saved) Object.assign(saved.draft,labels);
          else { browsing[id]=labels; categoriesChanged=true; }
        } else if (saved && field==='price') saved.draft.price=String(next.price);
        else if (saved && field==='status') saved.status=next.status;
      }
      const writes=[];
      if (localChanged) writes.push([storageKey,local]);
      if (categoriesChanged) writes.push([categoryKey(storageKey),browsing]);
      if (publicChanged) writes.push([publicKey,publishedRows]);
      return writes;
    }};
  }
  return {bulkSource, browse, read, save, toggle, reveal, published, shared, lock, all:() => records(key())};
})();
