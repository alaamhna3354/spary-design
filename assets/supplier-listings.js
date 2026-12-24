'use strict';

// The old catalogue and offer samples reused four numeric IDs for different parts.
// Keep the original IDs for catalogue links. Writes always require a listing key too.
window.supplierListings = (() => {
  const pricing = window.listingPricing;
  const scenario = new URLSearchParams(location.search).get('scenario') === 'active';
  const namespace=()=>window.SparyRoleContext?.namespace() || '';
  const key = ()=>'spary-supplier-listings-v2' + (scenario ? ':active' : '')+namespace();
  const lockMessage = 'السعر والحد الأدنى وشرائح السعر مقفلة حتى إيقاف العرض أو انتهائه.';
  const outdated = 'تغيّرت بيانات السعر. أعد فتح القطعة قبل المتابعة.';
  const prices = list => (list || []).map(r=>({min:Number(r.min ?? r[0]),price:Number(r.price ?? r[1])}));
  const gifts = list => (list || []).map(r=>({min:Number(r.min ?? r[0]),qty:Number(r.qty ?? r[1])}));
  const equal = (a,b) => JSON.stringify(a) === JSON.stringify(b);
  // Original labels belong to the 2026 preview. Never move their end dates forward.
  function expiryOf(value='') {
    const text = String(value || '').replace(/^(ينتهي\s+)+/,'').trim();
    if (!text || text === 'لا ينتهي') return '';
    const date = text.match(/^(\d{1,2}) (تشرين الثاني|كانون الأول)$/);
    return date ? '2026-' + (date[2]==='تشرين الثاني'?'11':'12') + '-' + date[1].padStart(2,'0') : text;
  }
  function terms(row) {
    if (row.status === 'draft') return row;
    if (!row.termsVersion) {
      const original = seeds.find(s=>s.listingKey===row.listingKey);
      const prior = prices(row.tiers);
      const ordinary = prices(row.catalogTiers || original?.tiers);
      // Old custom sale tiers remain a distinct legacy offer until stopped or expired.
      row.legacyPricing = !!(row.pricingActive && prior.length && !equal(ordinary,prior));
      row.legacyTiers = row.legacyPricing ? prior : [];
      row.catalogTiers = ordinary;
      row.discount = row.legacyPricing ? 0 : Number(String(row.discount || '').match(/[\d.]+/)?.[0] || 0);
      row.bonus = gifts(row.bonus);
      row.pricingExpiry = expiryOf(row.pricingExpiry ?? row.expiry);
      row.bonusExpiry = expiryOf(row.bonusExpiry ?? row.expiry);
      if (scenario && !row.changed && [1004,1019].includes(row.id)) {
        row.demoOffer = true;
        if (row.id===1004) row.discount = 10;
        else row.bonus = [{min:10,qty:1}];
      }
      row.termsVersion = 1;
      row.priceRevision = 0;
      const first = {min:row.min || 1,price:row.basePrice};
      if (!ordinary.length || !equal(ordinary[0],first)) {
        row.catalogTiers = [first,...ordinary.slice(1)];
      }
    }
    row.tiers = row.catalogTiers.map(t=>[t.min,t.price]);
    const sale = !!(row.discount || row.legacyPricing);
    row.pricingActive = sale && pricing.active(row.pricingExpiry);
    row.bonusActive = !!row.bonus.length && pricing.active(row.bonusExpiry);
    row.expiredPricing = sale && !row.pricingActive;
    row.expiredBonus = !!row.bonus.length && !row.bonusActive;
    row.priceLocked = row.pricingActive || row.bonusActive;
    row.liveKinds = (row.pricingActive ? 'price' : '') + (row.bonusActive ? 'gift' : '');
    row.expiry = row.pricingActive ? row.pricingExpiry : row.bonusActive ? row.bonusExpiry : '';
    return row;
  }
  const legacyKey = 'spary-supplier-catalog-products';
  const originals = [
    { id: 1, oem: '58101-3XA30', status: 'published', category: 'فرامل', min: 10, tiers: [[10, 18.2], [50, 16.8], [100, 15.5]], discount: 'خصم 8%', expiry: 'ينتهي 30 تشرين الثاني', stock: 'متوفر', updated: 'اليوم، 09:42' },
    { id: 4, oem: '04465-47070', status: 'published', category: 'فرامل', min: 6, tiers: [[6, 26], [24, 24.5], [60, 22.8]], discount: '', expiry: '', stock: 'متوفر', updated: 'أمس، 16:20' },
    { id: 6, oem: 'G9280-47031', status: 'published', category: 'هايبرد', min: 2, tiers: [[2, 338], [6, 325], [12, 309]], discount: 'خصم 5%', expiry: 'ينتهي 15 كانون الأول', stock: 'كمية محدودة', updated: 'قبل يومين' },
    { id: 11, oem: '16400-0T040', status: 'hidden', category: 'تبريد', min: 4, tiers: [[4, 42], [20, 39], [50, 36.5]], discount: '', expiry: '', stock: 'مخفي عن التجار', updated: 'قبل 3 أيام' },
    { id: 14, oem: '26300-35505', status: 'published', category: 'فلاتر', min: 25, tiers: [[25, 2.7], [100, 2.35], [250, 2.1]], discount: '', expiry: '', stock: 'متوفر', updated: 'قبل 5 أيام' },
    { id: 19, oem: 'LM-2318', status: 'published', category: 'زيوت', min: 12, tiers: [[12, 15.4], [48, 14.1], [120, 12.9]], discount: 'خصم 10%', expiry: 'ينتهي 25 تشرين الثاني', stock: 'متوفر', updated: 'قبل أسبوع' },
    { id: 22, oem: 'BS-01', status: 'published', category: 'إكسسوارات', min: 0, tiers: [], basePrice: 12.5, discount: '', expiry: '', stock: 'متوفر', updated: 'قبل 4 أيام', customName: 'غطاء مقعد عام', customBrand: 'Bamboo Seat', customOem: 'BS-01', customCars: 'قطعة عامة لكل السيارات' }
  ];
  const offered = [
    { id: 1001, nameId:'pads_f', category:'فرامل', mk:'toyota', md:'corolla', name: 'فحمات فرامل أمامية', fit: 'Toyota Corolla 2015–2018', oem: '04465-0D180', image: 'offer-placeholder.webp', basePrice: 18.2, min: 10, tiers: [[10, 18.2], [50, 16.8], [100, 15.5]], bonus: [[10, 2], [50, 6]], expiry: '30 تشرين الثاني', condition: 'new', originality: 'original', warranty: 'أسبوعين' },
    { id: 1004, nameId:'shock', category:'التعليق', mk:'kia', md:'sportage', name: 'مساعدات أمامية', fit: 'Kia Sportage 2016–2019', oem: '54650-D9000', image: 'offer-shock.webp', basePrice: 26, min: 6, tiers: [[6, 26]], bonus: null, expiry: '', condition: 'new', originality: 'commercial' },
    { id: 1006, nameId:'headlight', category:'إضاءة', mk:'hyundai', md:'avante', name: 'مصباح أمامي يمين', fit: 'Hyundai Elantra 2011–2015', oem: '92102-3X000', image: 'offer-headlight.webp', basePrice: 338, min: 2, tiers: [[2, 338], [6, 325], [12, 309]], bonus: [[12, 1], [24, 3]], expiry: '15 كانون الأول', condition: 'new', originality: 'aftermarket', warranty: 'أسبوع' },
    { id: 1019, nameId:'filter', category:'فلاتر', mk:'toyota', md:'corolla', name: 'فلتر زيت المحرك', fit: 'Toyota Corolla 2015–2018', oem: '90915-YZZD1', illustration: 'oil-filter', basePrice: 4.8, min: 10, tiers: [[10, 4.8], [50, 4.2]], bonus: null, expiry: '', condition: 'new', originality: 'commercial' }
  ];
  const seeds = [...originals.map(row => {
    // Resolve the exact source once. Never use a first match by part name.
    const part = L.find(item => item.id === row.id && item.oem === row.oem);
    if (!part) throw Error('تعذّر ربط سجل الكتالوج برقم القطعة.');
    const name = NAMES.find(item => item.id === part.n);
    return {...row, listingKey:'catalog:' + row.id + ':' + row.oem, nameId:part.n,
      name:row.customName || name?.name, brand:row.customBrand || part.brand, origin:part.origin,
      fit:row.customCars || part.cars, mk:part.mk, md:part.md, universal:!part.mk && !part.md,
      image:part.pic, bg:part.bg, condition:part.cond,
      originality:part.auth === 'agency' ? 'original' : part.auth === 'trader' ? 'commercial' : part.auth,
      warranty:part.war, basePrice:row.basePrice ?? row.tiers[0][1], bonus:[],
      pricingActive:Boolean(row.discount), catalogTiers:row.tiers};
  }), ...offered.map(row => ({
    ...row, listingKey:'offer:' + row.id + ':' + row.oem,
    brand:'', origin:'', status:'published', stock:'متوفر', updated:'من العروض', discount:'', pricingActive:Boolean(row.tiers.length)
  }))];
  const readError = 'تعذّر فتح التغييرات المحلية. تظهر بيانات المعاينة الأصلية فقط.';
  let warning = '';
  function load(strict = false) {
    let patches = [];
    try {
      warning = '';
      const raw = sessionStorage.getItem(key());
      if (raw === null && !namespace() && sessionStorage.getItem(legacyKey))
        warning = 'لم ندمج تغييرات المعاينة القديمة لتداخل أرقام أصناف مختلفة.';
      patches = raw === null ? [] : JSON.parse(raw);
      if (!Array.isArray(patches) || patches.some(row => !row.listingKey || !Number.isSafeInteger(row.id))) throw Error();
    } catch {
      warning = readError;
      if (strict) throw Error(readError);
      patches = [];
    }
    const base = seeds.map(item => {
      const patch = patches.find(row => row.listingKey === item.listingKey && row.id === item.id && row.oem === item.oem);
      return {...item, ...patch};
    });
    const added = patches.filter(row => row.listingKey === 'added:' + row.id && row.id > 1019);
    return structuredClone([...added, ...base]).map(terms);
  }
  const image = row => {
    if (row.illustration) return '';
    if (row.photos?.[0]) return row.photos[0];
    if (row.image) return '../../assets/' + row.image;
    const name = NAMES.find(item => item.id === row.nameId);
    return name && row.bg ? img(name.img, row.bg, row.id) : '';
  };
  function display(row) {
    return {...row, imageSrc:image(row)};
  }
  const catalog = () => load().map(row => {
    const reference = row.originalKey && seeds.find(seed=>seed.listingKey===row.originalKey);
    const cover = row.editor?.photos?.[0];
    return {...row, imageSrc:cover || image(reference || row), illustration:cover ? undefined : (reference || row).illustration};
  });
  // Never expose unfinished records or unreviewed media to the offers picker.
  const forOffers = ({editor,videoKey,photos,...row}) => display({...row, photoPending:!!editor?.photos?.length});
  const offers = () => load().filter(row => row.status !== 'draft').map(forOffers);
  function requireOnline() {
    if (!navigator.onLine) throw Error('لا يوجد اتصال. لم تُحفظ التغييرات. أعد المحاولة عند عودة الاتصال.');
  }
  function commit(rows, updated) {
    requireOnline();
    // Store only modified records, with no generated image URLs in the seed data.
    const patches = rows.filter(row => row.changed && row.id !== updated.id);
    const {imageSrc, ...record} = updated;
    patches.unshift({...record, revision:crypto.randomUUID(), changed:true, updated:'الآن'});
    try { sessionStorage.setItem(key(),JSON.stringify(patches)); }
    catch { throw Error('تعذّر الحفظ في هذا التبويب. تحقّق من مساحة التخزين والأذونات ثم أعد المحاولة.'); }
    return forOffers(patches[0]);
  }
  function match(rows, product) {
    const item = rows.find(row => row.listingKey === product.listingKey && row.id === product.id && row.oem === product.oem);
    if (!item || item.status === 'draft') throw Error('تغيّرت هوية الصنف. أعد فتح الكتالوج.');
    return item;
  }
  function checkPrices(row, changed, confirmed) {
    const message = pricing.validate(row);
    if (message) throw Error(message);
    const drops = changed && !confirmed && pricing.drops(row);
    if (drops?.length) throw Object.assign(Error('راجع انخفاض إجمالي الطلب عند الانتقال إلى الشريحة التالية ووافق عليه.'), {drops});
  }
  function saveOffer(product, kind) {
    const rows = load(true), row = match(rows, product);
    if (row.priceRevision !== product.priceRevision || row.liveKinds !== product.liveKinds) throw Error(outdated);
    if (row.priceLocked && (Number(product.min)!==row.min || Number(product.basePrice)!==row.basePrice ||
        !equal(prices(product.catalogTiers),row.catalogTiers) || !equal(prices(product.tiers),row.catalogTiers)))
      throw Error(lockMessage);
    const clearing = kind==='pricing' && Number(product.discount)===0 && !product.legacyPricing ||
      kind==='bonus' && Array.isArray(product.bonus) && !product.bonus.length;
    if (row.status!=='published' && !clearing) throw Error('اختر قطعة منشورة لتعديل العرض.');
    const before = structuredClone(row);
    if (kind==='tiers') {
      if (row.priceLocked) throw Error(lockMessage);
      row.catalogTiers = prices(product.catalogTiers);
      row.basePrice = Number(product.basePrice);
      row.min = Number(product.min);
      if (!row.catalogTiers.length || !Number.isSafeInteger(row.min) || row.min<0)
        throw Error('راجع الحد الأدنى والشريحة الأولى.');
    } else {
      if (!['bonus','pricing'].includes(kind)) throw Error('اختر نوع العرض.');
      if (!clearing && (typeof product.expiry!=='string' || !pricing.active(product.expiry)))
        throw Error('حدّد تاريخ اليوم أو تاريخًا لاحقًا أو اختر «لا ينتهي».');
      const sale = kind==='pricing';
      const active = sale ? row.pricingActive : row.bonusActive;
      if (!clearing && !active && row.priceLocked) throw Error('أوقف العرض الحالي قبل إنشاء عرض آخر على القطعة.');
      if (clearing && !active) throw Error('لم يعد العرض ساريًا. أعد فتح القطعة.');
      if (sale) {
        if (!clearing && (active && (Number(product.discount)!==row.discount || !!product.legacyPricing!==row.legacyPricing) ||
            !active && product.legacyPricing)) throw Error(lockMessage);
        row.discount = Number(product.discount);
        if (!clearing && !row.legacyPricing && !(row.discount>0 && row.discount<100)) throw Error('أدخل نسبة خصم صالحة.');
        if (!active || clearing) { row.legacyPricing=false; row.legacyTiers=[]; }
        row.pricingExpiry = clearing ? '' : product.expiry;
      } else {
        const bonus = gifts(product.bonus);
        if (!clearing && !bonus.length) throw Error('أضف شريحة للبونص.');
        if (active && !clearing && !equal(bonus.map(b=>b.min),row.bonus.map(b=>b.min)))
          throw Error('يمكن تعديل عدد الهدايا فقط. أوقف البونص قبل تغيير كميات الشراء.');
        row.bonus = bonus;
        row.bonusExpiry = clearing ? '' : product.expiry;
      }
      if (clearing) row.demoOffer = false;
    }
    terms(row);
    const changed = kind==='tiers' ? !equal(before.catalogTiers,row.catalogTiers) : kind==='pricing' && !before.pricingActive;
    if (!clearing) checkPrices(row,changed,product.confirmedDrop===true);
    row.priceRevision++;
    if (kind==='tiers' && changed) row.catalogRevision = row.priceRevision;
    return commit(rows,row);
  }
  function toggle(product) {
    const rows = load(true), row = match(rows, product);
    if (product.status!==row.status) throw Error('تغيّر ظهور القطعة. أعد فتح الكتالوج قبل المتابعة.');
    row.status = row.status === 'hidden' ? 'published' : 'hidden';
    if (row.status === 'published' && row.stock === 'مخفي عن التجار') row.stock = 'ظاهر للتجار';
    return commit(rows,row);
  }
  const videos = new Map();
  const pending = new WeakMap();
  const savedIds = new WeakMap();
  let savedResult;
  const newId = rows => Math.max(Date.now(), ...rows.map(item => item.id)) + 1;
  const seedReference = row => listingIdentity.versions.find(v => v.oem === row.oem &&
    v.name.id === row.nameId && v.mk === (row.mk || '') && v.md === (row.md || '') &&
    v.years === (row.fit?.match(/\d{4}(?:–\d{4})?/)?.[0] || '') && (!row.brand || v.brand === row.brand))?.key || row.listingKey;
  function initial(row) {
    return {
      name:row.nameId, title:row.name, reference:seedReference(row), manual:false,
      variant:'', oem:row.oem, supplierCode:row.supplierCode || '', sellerCode:'',
      condition:row.condition, originality:row.originality, brand:row.brand || '',
      origin:row.origin || '', manufacturer:row.manufacturer || '',
      mk:row.mk || '', md:row.md || '', years:row.fit?.match(/\d{4}(?:–\d{4})?/)?.[0] || '',
      universal:!!row.universal, description:row.description || '', warranty:row.warranty || '',
      min:row.min ? String(row.min) : '', basePrice:String(row.basePrice ?? ''),
      photos:row.photos || [], video:'', extraCategories:[]
    };
  }
  // A promotion temporarily masks a proposal. Only a real catalogue reprice supersedes it.
  const priorPrices = (draft,source) => (draft.priceRevision || 0) < (source.catalogRevision || 0);
  function restore(row, rows) {
    const source = row.sourceId ? rows.find(r=>r.id===row.sourceId) : row;
    const draft = row.editor ? structuredClone(row.editor) : initial(row);
    draft.originalStatus = source?.status === 'draft' ? '' : source?.status || '';
    draft.pricingActive = !!source?.pricingActive;
    draft.priceLocked = !!source?.priceLocked;
    draft.bonusActive = !!source?.bonusActive;
    if (source && (draft.priceLocked || row.status!=='draft' || priorPrices(draft,source))) {
      draft.basePrice = String(source.basePrice);
      draft.min = source.min ? String(source.min) : '';
    }
    draft.priceRevision = source?.priceRevision || 0;
    const original = seeds.find(item => item.listingKey === source?.listingKey);
    if (original) draft.originalAsset = {imageSrc:image(original), illustration:original.illustration};
    const clip = videos.get(row.videoKey);
    if (clip && !listingMedia.fileFor(clip.url)) clip.url = listingMedia.attach(clip.file);
    draft.video = clip?.url || '';
    return {id:row.id, sourceId:row.sourceId, status:row.status, draft, tab:row.tab || 'details',
      query:row.query || '', category:row.queryCategory || '', manualOnly:!!row.manualOnly,
      videoExpired:!!row.videoKey && !clip};
  }
  function read(id) {
    const rows = load(true);
    const row = rows.find(r=>r.sourceId===Number(id) && r.status==='draft') || rows.find(r=>r.id===Number(id));
    return row ? restore(row,rows) : null;
  }
  async function photoPreview(url) {
    if (!url.startsWith('blob:')) return url;
    const file = listingMedia.fileFor(url);
    if (!file) throw Error('أعد اختيار الصورة قبل الحفظ.');
    if (file.size > 360000) {
      const source = new Image();
      source.src = url;
      await source.decode();
      const scale = Math.min(1,1080 / Math.max(source.naturalWidth,source.naturalHeight));
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1,Math.round(source.naturalWidth*scale));
      canvas.height = Math.max(1,Math.round(source.naturalHeight*scale));
      canvas.getContext('2d').drawImage(source,0,0,canvas.width,canvas.height);
      const data = canvas.toDataURL('image/webp',0.8);
      if (data.startsWith('data:image/webp;')) return data;
    }
    return new Promise((resolve,reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  }
  function fitText(d) {
    if (d.universal) return 'قطعة عامة';
    const cars = d.fitments || [d];
    return cars.map(vehicle => listingIdentity.vehicle(vehicle)).filter(Boolean).join(' · ');
  }
  async function saveEditor(input) {
    if (pending.has(input.draft)) return pending.get(input.draft);
    const task = persist({...input,id:input.id || savedIds.get(input.draft) || 0});
    pending.set(input.draft,task);
    try {
      const result = await task;
      savedIds.set(input.draft,result.id);
      savedResult = {id:result.id, status:result.status};
      return result;
    } finally { pending.delete(input.draft); }
  }
  async function persist({id, draft, status, tab, query, category, manualOnly, confirmedDrop, destination}) {
    requireOnline();
    const d = structuredClone(draft);
    const video = listingMedia.fileFor(d.video);
    d.video = '';
    delete d.originalAsset;
    try { d.photos = await Promise.all((d.photos || []).map(photoPreview)); }
    catch { throw Error('تعذّر حفظ الصور. راجع الملفات وأعد المحاولة.'); }
    const rows = load(true);
    const current = rows.find(r => r.id === Number(id));
    if (id && !current) throw Error('لم يعد هذا الصنف متاحًا. ارجع إلى الكتالوج.');
    if (id && rows.some(r=>r.sourceId===Number(id))) throw Error('للقطعة مسودة تعديل. افتح المسودة للمتابعة.');
    const source = current?.status === 'draft' ? rows.find(r=>r.id===current.sourceId) : current;
    if (source?.priceLocked && (Number(d.basePrice)!==source.basePrice || Number(d.min)!==source.min))
      throw Error(lockMessage);
    if (source && (d.priceRevision || 0)!==source.priceRevision) throw Error(outdated);
    if (source && (source.nameId !== d.name || d.reference !== (source.editor?.reference || seedReference(source)))) {
      throw Error('تغيّرت هوية الصنف. ابدأ إضافة قطعة جديدة حتى لا تنتقل عروض الصنف السابق.');
    }
    const editing = status === 'draft';
    if (editing && ['tiers','pricing','bonus'].includes(destination)) d.afterPublish=destination;
    else delete d.afterPublish;
    if (editing && current?.status==='draft' && source?.priceLocked && !priorPrices(current.editor,source)) {
      // Saving unrelated edits during the lock keeps the proposal private in this draft.
      d.basePrice = current.editor.basePrice;
      d.min = current.editor.min;
    }
    const target = editing ? (current?.status === 'draft' ? current.id : newId(rows)) : source?.id || current?.id || newId(rows);
    const item = editing ? null : source;
    const identity = listingIdentity.byId(d.name);
    const row = {
      ...(item || {id:target,listingKey:'added:'+target,tiers:[],bonus:[],expiry:'',discount:'',pricingActive:false,stock:'متوفر'}),
      sourceId:editing ? source?.id || null : null,
      nameId:d.name, name:source?.name || identity?.name || (query?.trim() ? 'بحث عن ' + query.trim() : 'قطعة دون اسم'),
      variant:d.variant, condition:d.condition, originality:d.originality,
      brand:d.brand || '', origin:d.origin || '', oem:d.oem || '', sellerCode:d.sellerCode || '', supplierCode:d.supplierCode || '',
      min:Number(d.min) || 0, basePrice:Number(d.basePrice) > 0 ? Number(d.basePrice) : null,
      category:listingIdentity.categories[d.primaryCategory] || source?.category || listingIdentity.category(d.name),
      manufacturer:d.manufacturer || '', mk:d.mk, md:d.md, universal:!!d.universal,
      fit:fitText(d), warranty:d.warranty || '', editor:d, videoKey:video ? crypto.randomUUID() : '',
      status:editing ? 'draft' : source?.status === 'hidden' ? 'hidden' : 'published',
      tab:editing ? tab : 'details', query:editing ? query : '', queryCategory:editing ? category : '',
      manualOnly:editing && !!manualOnly
    };
    if (editing && source) row.originalKey = source.listingKey;
    if (!editing) {
      const changed = !source || row.min!==source.min || row.basePrice!==source.basePrice;
      if (changed) {
        terms(row);
        row.catalogTiers[0] = {min:row.min || 1,price:row.basePrice};
        terms(row);
        checkPrices(row,true,confirmedDrop===true);
        row.catalogRevision = ++row.priceRevision;
      }
    }
    const kept = rows.filter(r=>editing || r.id !== current?.id);
    commit(kept,row);
    if (current?.id === target || current?.status === 'draft') videos.delete(current.videoKey);
    if (video) videos.set(row.videoKey,{file:video,url:draft.video});
    return restore(row,rows);
  }
  function finish(id) {
    if (savedResult?.id === id) {
      const message = savedResult.status === 'draft' ? 'حُفظت المسودة في هذا التبويب.' :
        savedResult.status === 'hidden' ? 'حُفظت التغييرات وبقيت القطعة مخفية.' : 'حُفظت القطعة ونُشرت في المعاينة.';
      try { sessionStorage.setItem('spary-supplier-catalog-toast',message); } catch {}
    }
    const url = new URL('./index.html',location.href);
    if (scenario) url.searchParams.set('scenario','active');
    url.searchParams.set('saved',String(id));
    location.replace(SparyRoleContext.link(url.href));
  }
  function offerUrl(id, kind) {
    const url = new URL('../SUP-06-supplier-offers/index.html', location.href);
    url.searchParams.set('tab',['tiers','bonus','pricing'].includes(kind) ? kind : 'tiers');
    if (scenario) url.searchParams.set('scenario','active');
    url.searchParams.set('listing',String(id));
    return SparyRoleContext.link(url.href);
  }
  function bulkSource() {
    const query=new URLSearchParams(location.search);
    if (!document.getElementById('supplier-catalog-app') || query.get('as')==='customer' ||
        ['offline','unauthorized','permission','error','loading'].includes(query.get('state')))
      throw Error('التعديل متاح من كتالوج المورّد فقط.');
    const saved=load(true);
    const byId=new Map(saved.map(item=>[item.id,item]));
    const rows=saved.map(r=>({
      id:r.id,type:r.nameId,name:r.name,brand:r.brand,fit:r.fit,oem:r.oem || r.sellerCode || r.supplierCode || '',
      status:r.status,price:r.basePrice,min:r.min,tiers:r.catalogTiers,priceLocked:r.priceLocked,
      category:r.editor?.primaryCategory,extra:r.editor?.extraCategories,revision:r.revision || r.priceRevision,
      identity:r.listingKey
    }));
    const tenant=key();
    return {tenant,rows,prepare(changes) {
      requireOnline();
      if(tenant!==key())throw Error('تغيّر الحساب. افتح الكتالوج مجددًا.');
      for (const {id,next,field,revision} of changes) {
        const row=byId.get(id);
        row.revision=revision;
        row.changed=true;
        row.updated='الآن';
        if (field==='status') {
          row.status=next.status;
          if (next.status==='published' && row.stock==='مخفي عن التجار') row.stock='ظاهر للتجار';
        } else if (field==='category') {
          row.editor ||= initial(row);
          row.editor.primaryCategory=next.category;
          row.editor.extraCategories=next.categories.filter(c=>c!==next.category);
          row.category=listingIdentity.categories[next.category];
        } else if (field==='price') {
          if (row.priceLocked) throw Error(lockMessage);
          row.basePrice=next.price;
          row.catalogTiers=next.tiers;
          row.catalogRevision=++row.priceRevision;
          if (row.editor) row.editor.basePrice=String(next.price);
          terms(row);
        }
      }
      return [[tenant,saved.filter(row=>row.changed)]];
    }};
  }
  // A buyer gets a projection of a published listing, never a saved form,
  // review media, internal SKU, draft or a supplier's editing operations.
  function market() {
    const access=window.SparyShopping?.specialtyAccess();
    if (!access?.allowed) return [];
    return load(true).filter(row=>{
      if(row.status!=='published')return false;
      const cars=row.universal?[]:row.editor?.fitments || [row];
      return access.match(row.nameId,cars.filter(c=>c.mk && c.md).map(c=>c.mk));
    }).map(row=>{
      const original=seeds.find(p=>p.listingKey===row.listingKey);
      return {
        id:row.id,name:row.name,nameId:row.nameId,oem:row.oem || row.sellerCode || '',fit:row.fit,
        primary:row.editor?.primaryCategory,extra:row.editor?.extraCategories || [],
        brand:row.brand,manufacturer:row.manufacturer,origin:row.origin,condition:row.condition,
        originality:row.originality,warranty:row.warranty,model:modelOf(row.mk,row.md)?.name || '',
        maker:makeOf(row.mk)?.name || '',variant:row.variant || '',
        image:original?.image,imageSrc:original ? image(original) : '',illustration:original?.illustration,
        min:row.min || 1,basePrice:row.basePrice,catalogTiers:row.catalogTiers,
        discount:row.pricingActive?row.discount:0,bonus:row.bonusActive?row.bonus:[],
        pricingActive:row.pricingActive,bonusActive:row.bonusActive,pricingExpiry:row.pricingExpiry,
        bonusExpiry:row.bonusExpiry,legacyPricing:row.pricingActive && row.legacyPricing,
        legacyTiers:row.pricingActive?row.legacyTiers:[]
      };
    });
  }
  if (!document.querySelector('#supplier-catalog-app,#supplier-part-editor-app,#supplier-offers-app')) return {market};
  return {bulkSource, catalog, offers, saveOffer, toggle, read, saveEditor, finish, offerUrl, notice:() => warning};
})();
