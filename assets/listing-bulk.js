'use strict';

// Bulk review reuses the seller's listing IDs and persisted terms. Sample scenarios
// are isolated in their own tab records and never added to a seller's catalogue.
window.listingBulk=(()=>{
  const scenarios=['large','category','limit','partial','drop'];
  const scenario=new URLSearchParams(location.search).get('bulk');
  const plans=new WeakMap(), attempts=new WeakMap(), completed=new WeakMap();
  const money=n=>Number(n).toFixed(3)+' د.أ';
  const labels=()=>listingIdentity.categories;
  const categoryName=id=>labels()[id] || 'دون فئة';
  const keyFor=type=>Object.keys(labels()).find(c=>labels()[c]===listingIdentity.category(type)) || '';
  const changes=(before,after)=>({before,after});
  function sample(role,kind) {
    const key='spary-bulk-sample-v1:'+role+':'+kind;
    const patches=JSON.parse(sessionStorage.getItem(key) || '{}');
    const count={large:1240,category:100,limit:8,partial:6,drop:5}[kind];
    const rows=Array.from({length:count},(_,index)=>{
      const id=index+1, pads=id%2===1;
      let category=pads?'brakes':'filters',extra=[],status='published',price=10,tiers=[],priceLocked=false;
      if (kind==='category') {
        category=id<=30?'brakes':'engine';
        if (id>30) extra=['brakes'];
      }
      if (kind==='limit') status=id<=5?'hidden':id===6?'published':id===7?'draft':'inactive';
      if (kind==='drop') {
        const breaks=[
          [[1,9.5],[51,9.375]],
          [[1,10],[50,9.375],[100,8.5]],
          [[1,10],[21,9.5],[51,9.375]],
          [[1,10],[50,9.375]],
          [[1,10],[21,9.5],[50,9.375]]
        ][index];
        priceLocked=id===4;
        price=breaks[0][1];
        if (role==='supplier') tiers=breaks.map(([min,price])=>({min,price}));
      }
      if (role==='supplier' && !tiers.length) tiers=[{min:1,price}];
      return {id,name:(pads?'فحمات أمامية ':'فلتر زيت ')+id,oem:'SKU-'+String(id).padStart(4,'0'),
        status,category,extra,price,tiers,min:1,priceLocked,...patches[id]};
    });
    return {tenant:kind,rows,limit:kind==='limit'?Math.max(0,3-rows.filter(r=>r.status==='published').length):null,
      prepare(entries) {
        for (const {id,revision,next} of entries) {
          patches[id]={price:next.price,tiers:next.tiers,status:next.status,category:next.category,
            extra:next.categories.filter(c=>c!==next.category),revision};
        }
        return [[key,patches]];
      }};
  }
  function source(role) {
    if (!['supplier','merchant'].includes(role)) throw Error('اختر كتالوج البائع.');
    const store=role==='supplier'?window.supplierListings:window.merchantListings;
    const real=store.bulkSource();
    const db=scenarios.includes(scenario)?sample(role,scenario):real;
    const rows=db.rows.map(item=>{
      const category=item.category || keyFor(item.type);
      const categories=[...new Set([category,...(item.extra || [])].filter(c=>Object.hasOwn(labels(),c)))];
      return {id:item.id,name:item.name || 'قطعة دون اسم',oem:item.oem || '',brand:item.brand || '',fit:item.fit || '',
        status:item.status,price:Number(item.price) || 0,min:item.min || 1,priceLocked:!!item.priceLocked,
        category,categories,tiers:item.tiers || [],revision:item.revision,identity:item.identity || item.type};
    });
    const byId=new Map(rows.map(row=>[row.id,row]));
    if (rows.length!==byId.size) throw Error('تكرّر معرّف قطعة. أعد فتح الكتالوج.');
    return {...db,role,rows,byId,undoKey:'spary-bulk-undo-v1:'+role+':'+db.tenant};
  }
  function reviewPrice(row,role,action,snapshot) {
    if (row.priceLocked) return {reason:'السعر مقفل لعرض سارٍ.'};
    if (action.type==='undo' && (!snapshot || snapshot.revision!==row.revision ||
        snapshot.appliedPrice!==row.price || JSON.stringify(snapshot.appliedTiers)!==JSON.stringify(row.tiers)))
      return {reason:'تغيّرت القطعة بعد تعديل الدفعة.'};
    const wholesale=role==='supplier';
    const scope=action.scope || 'base';
    const starts=new Set((action.starts || []).map(Number));
    const rows=wholesale ? row.tiers : [{min:1,price:row.price}];
    let proposed;
    if (snapshot) proposed=wholesale?snapshot.tiers:[{min:1,price:snapshot.price}];
    else {
      if (!['base','all','some'].includes(scope) || (!wholesale && scope!=='base')) return {reason:'اختيار الشرائح غير متاح لهذه القطعة.'};
      const matches=(r,i)=>scope==='all' || (scope==='base'?i===0:i>0 && starts.has(r.min));
      if (!rows.some(matches)) return {reason:'لا توجد شريحة إضافية تبدأ بالكمية المحددة.'};
      proposed=rows.map((r,i)=>matches(r,i)?{...r,price:listingPricing.adjust(r.price,Number(action.percent))}:r);
    }
    if (!proposed?.length || proposed.length!==rows.length || proposed.some((r,i)=>r.min!==rows[i].min || !r.price))
      return {reason:'سعر غير صالح بعد التقريب أو تغيّرت الشرائح.'};
    const affected=proposed.map((r,i)=>r.price!==rows[i].price?i:-1).filter(i=>i!==-1);
    if (!affected.length) return {reason:'لم يتغيّر السعر بعد التقريب.'};
    const terms={min:row.min,basePrice:proposed[0].price,catalogTiers:proposed};
    const problem=listingPricing.validate(terms);
    if (problem) return {reason:problem};
    const drops=listingPricing.drops(terms).filter(d=>{
      const i=proposed.findIndex(r=>r.min===d.min);
      return affected.includes(i) || affected.includes(i-1);
    }).map(d=>({...d,id:row.id,name:row.name}));
    const describe=prices=>affected.map(i=>!i?money(prices[i].price):'من '+prices[i].min+' قطعة '+money(prices[i].price)).join('، ');
    return {field:'price',...changes(describe(rows),describe(proposed)),drops,
      next:{...row,price:terms.basePrice,tiers:wholesale?proposed:[]}};
  }
  function assess(row,role,action,snapshot) {
    if (!row) return {reason:'القطعة لم تعد متاحة.'};
    if (!['hidden','published'].includes(row.status)) return {reason:row.status==='draft'?'مسودة غير منشورة.':'قطعة غير فعّالة.'};
    const {type,category,replacement}=action;
    if (type==='price' || type==='undo') return reviewPrice(row,role,action,snapshot);
    if (type==='show' || type==='hide') {
      const status=type==='show'?'published':'hidden';
      if (row.status===status) return {reason:type==='show'?'منشورة مسبقًا.':'مخفية مسبقًا.'};
      const names={hidden:'مخفية',published:'منشورة'};
      return {field:'status',next:{...row,status},...changes(names[row.status],names[status])};
    }
    if (!['primary','add','remove'].includes(type) || !Object.hasOwn(labels(),category)) return {reason:'حدّد فئة صالحة.'};
    let primary=row.category, list=row.categories.slice();
    if (type==='primary') {
      if (category===primary) return {reason:'هذه الفئة رئيسية بالفعل.'};
      list=list.filter(c=>c!==primary);
      primary=category;
    }
    if (type==='add') {
      if (list.includes(category)) return {reason:'الفئة مضافة مسبقًا.'};
      list.push(category);
    }
    if (type==='remove') {
      if (!list.includes(category)) return {reason:'الفئة غير مضافة.'};
      if (category===primary) {
        if (!Object.hasOwn(labels(),replacement) || category===replacement) return {reason:'فئة رئيسية تحتاج بديلًا صريحًا.'};
        primary=replacement;
      }
      list=list.filter(c=>c!==category);
    }
    if (!primary) return {reason:'اختر فئة رئيسية أولًا.'};
    const next={...row,category:primary,categories:[...new Set([primary,...list])]};
    const describe=p=>p.categories.map(c=>categoryName(c)+(c===p.category?' (رئيسية)':'')).join('، ') || 'دون فئة';
    return {field:'category',next,...changes(describe(row),describe(next))};
  }
  const readUndo=db=>JSON.parse(sessionStorage.getItem(db.undoKey) || 'null');
  function build(db,ids,action,undo) {
    const {role,tenant}=db;
    const eligible=[],excluded=[],drops=[],changesById=new Map();
    const originals=new Map(undo?.rows.map(r=>[r.id,r]));
    for (const id of new Set(Array.from(ids,Number))) {
      const row=db.byId.get(id);
      const {next,field,...detail}=assess(row,role,action,originals.get(id));
      const view={id,name:'قطعة غير متاحة',...row,reason:'',before:'',after:'',drops:[],...detail};
      if (!next) { excluded.push(view); continue; }
      eligible.push(view);
      changesById.set(id,{id,next,field,revision:crypto.randomUUID()});
      drops.push(...view.drops);
    }
    const limit=action.type==='show'?db.limit ?? null:null;
    const plan={role,tenant,action,eligible,excluded,drops,limit};
    plans.set(plan,{changesById,undoId:undo?.id,initial:structuredClone(plan),batch:crypto.randomUUID()});
    return plan;
  }
  function preview(role,ids,action) {
    if (action.type==='undo') return previewUndo(role);
    return build(source(role),ids,structuredClone(action));
  }
  function previewUndo(role) {
    const db=source(role), undo=readUndo(db);
    return build(db,undo?.rows.map(r=>r.id) || [],{type:'undo'},undo);
  }
  // Keep catalogue patches and the price-undo snapshot together, including
  // when the browser rejects one write because the preview tab is full.
  function commit(entries) {
    if (!navigator.onLine) throw Error('تعذّر الاتصال. أعد المحاولة بعد عودته.');
    const values=entries.map(([key,data])=>[key,JSON.stringify(data),sessionStorage.getItem(key)]);
    const applied=[];
    try {
      for (const [key,data,old] of values) {
        sessionStorage.setItem(key,data);
        applied.push([key,old]);
      }
    } catch {
      for (const [key,old] of applied.reverse()) {
        if (old===null) sessionStorage.removeItem(key);
        else sessionStorage.setItem(key,old);
      }
      throw Error('تعذّر الحفظ في هذا التبويب. تحقّق من مساحة التخزين والأذونات.');
    }
  }
  function run(meta,pending,previous) {
    const {initial,changesById,undoId,batch}=meta;
    const {role,action}=initial;
    const success=[...(previous?.success || [])], excluded=[...(previous?.excluded || initial.excluded)], failed=[];
    const verified=[];
    try {
      const db=source(role);
      if (db.tenant!==initial.tenant) throw Error('تغيّر حساب البائع. ارجع إلى الكتالوج.');
      const history=['price','undo'].includes(action.type)?readUndo(db):null;
      if (action.type==='undo' && undoId!==history?.id || action.type==='price' && success.length && history?.id!==batch)
        throw Error('تغيّرت آخر دفعة أسعار. راجع النتائج قبل المتابعة.');
      for (const row of pending) {
        const live=db.byId.get(row.id);
        const reason=!live?'القطعة لم تعد متاحة.':
          changesById.get(row.id).field==='price' && live.priceLocked?'السعر مقفل لعرض سارٍ.':
          Object.keys(live).some(k=>JSON.stringify(row[k])!==JSON.stringify(live[k]))?'تغيّرت القطعة بعد المراجعة.':'';
        if (reason) excluded.push({...row,reason});
        else verified.push(row);
      }
      if (action.type==='show' && db.limit!==null && db.limit!==undefined && verified.length>db.limit)
        throw Error('تغيّرت السعة. اختر القطع المتاحة بالاسم من جديد.');
      if (!previous && scenario==='partial' && action.type!=='undo' && verified.length)
        failed.push({...verified.shift(),reason:'تعذّر الحفظ مؤقتًا في مثال المعاينة.'});
      if (verified.length) {
        const updates=verified.map(row=>changesById.get(row.id));
        const writes=db.prepare(updates);
        if (action.type==='price') {
          const snapshots=verified.map(row=>{
            const {revision,next}=changesById.get(row.id);
            return {id:row.id,revision,price:row.price,tiers:row.tiers,appliedPrice:next.price,appliedTiers:next.tiers};
          });
          writes.push([db.undoKey,{id:batch,rows:[...(history?.id===batch?history.rows:[]),...snapshots]}]);
        } else if (action.type==='undo') {
          const done=new Set(verified.map(r=>r.id));
          writes.push([db.undoKey,{id:batch,rows:history.rows.filter(r=>!done.has(r.id))}]);
        }
        commit(writes);
        success.push(...verified);
      }
    } catch (error) {
      const ignored=new Set([...excluded,...failed].map(r=>r.id));
      for (const row of pending) if (!ignored.has(row.id)) failed.push({...row,reason:error.message || 'تعذّر حفظ التعديلات.'});
    }
    const result={role,action,success,failed,excluded};
    attempts.set(result,{meta,prior:structuredClone(result)});
    return result;
  }
  function apply(plan,confirmedDrop=false) {
    if (completed.has(plan)) return completed.get(plan);
    const meta=plans.get(plan);
    if (!meta) throw Error('افتح المراجعة من جديد.');
    const {eligible,drops,limit}=meta.initial;
    if (!eligible.length) throw Error('لا توجد قطع مؤهلة.');
    if (limit!==null && eligible.length>limit) throw Error('اختر القطع التي تريد نشرها ضمن السعة المتاحة.');
    if (drops.length && !confirmedDrop) throw Error('راجع انخفاض إجمالي الشراء ثم أكّد موافقتك.');
    const result=run(meta,eligible);
    completed.set(plan,result);
    return result;
  }
  function retry(result) {
    if (completed.has(result)) return completed.get(result);
    const ctx=attempts.get(result);
    if (!ctx?.prior.failed.length) throw Error('لا توجد تغييرات متعثرة لإعادة المحاولة.');
    const ids=new Set(ctx.prior.failed.map(row=>row.id));
    const pending=ctx.meta.initial.eligible.filter(row=>ids.has(row.id));
    const next=run(ctx.meta,pending,ctx.prior);
    completed.set(result,next);
    return next;
  }
  return {rows:role=>source(role).rows,preview,apply,retry,previewUndo,
    canUndo:role=>readUndo(source(role))?.rows.length || 0,
    undo:(role,confirmed=false)=>apply(previewUndo(role),confirmed)};
})();
