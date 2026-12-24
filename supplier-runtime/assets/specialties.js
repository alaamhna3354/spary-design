'use strict';

// Independent local review samples. None of the URL examples may expand a
// merchant's actual assignment once the review account has been configured.
window.SparySpecialties=(()=>{
  const roles=window.SparyRoleContext;
  const labels={
    brakes:'الفرامل',suspension:'التعليق',lighting:'الإنارة',electrical:'الكهرباء',
    engine:'المحرك',filters:'الفلاتر',oils:'الزيوت والسوائل',accessories:'الإكسسوارات',
    japanese:'السيارات اليابانية',korean:'السيارات الكورية',german:'السيارات الألمانية',
    american:'السيارات الأمريكية'
  };
  const id=key=>'spc_'+key;
  const valid=new Set(Object.keys(labels).map(id));
  const options=()=>Object.entries(labels).map(([key,label])=>({id:id(key),label}));
  const query=new URLSearchParams(location.search);
  const preset=query.get('state')==='no-specialty'?'none':query.get('specialty') || '';
  const presets={none:[],local:['accessories'],secondary:['filters'],ancestor:['engine']};
  const knownPreset=!preset || Object.hasOwn(presets,preset) || Object.hasOwn(labels,preset);
  const statuses=['approved','pending','proof','rejected'];
  const initial=(role,fixture)=>{
    const selected=fixture?(presets[fixture] || [fixture]):
      role==='supplier'?['korean','japanese']:['japanese','korean','oils','accessories'];
    return {approved:selected.map(id),pending:[],proof:[],rejected:[]};
  };
  const storageKey=()=> 'spary-specialties:v1:'+roles.namespace();
  const slot=(persona,role,sample=preset)=>[persona,role,sample].join(':');
  function verify(persona,role){
    if(!['merchant','supplier'].includes(role) || !roles.has(persona,role) || query.getAll('specialty').length>1 || !knownPreset)
      throw Error('تعذّر تحديد الحساب والاختصاصات.');
  }
  function load(){
    try{
      const data=JSON.parse(sessionStorage.getItem(storageKey())??'{}');
      if(!data || Array.isArray(data) || typeof data!=='object')throw Error();
      return data;
    } catch {throw Error('تعذّر قراءة الاختصاصات. أعد المحاولة.');}
  }
  function current(data,persona,role,sample=preset){
    verify(persona,role);
    const row=data[slot(persona,role,sample)] ?? initial(role,sample);
    if(!statuses.every(k=>Array.isArray(row[k]) && row[k].every(v=>valid.has(v))))throw Error('تعذّر التحقّق من الاختصاصات.');
    return structuredClone(row);
  }
  function read(persona,role){
    if(roles.resolve(persona)!==persona)throw Error('افتح الاختصاصات من حسابك.');
    return current(load(),persona,role);
  }
  function save(data){
    if(!navigator.onLine || ['offline','error','permission','unauthorized'].includes(query.get('state')))
      throw Error('تعذّر حفظ التعديل. تحقّق من الاتصال ثم أعد المحاولة.');
    try{sessionStorage.setItem(storageKey(),JSON.stringify(data));}
    catch {throw Error('تعذّر حفظ الاختصاصات في هذا التبويب. لم نغيّر الأهلية.');}
    document.dispatchEvent(new Event('spary:specialties'));
  }
  // Called on explicit approval of the role, never on application submission.
  function register(persona,role,ids,oldPersona=''){
    verify(persona,role);
    if(!Array.isArray(ids) || ids.length>20 || new Set(ids).size!==ids.length || ids.some(v=>!valid.has(v)))
      throw Error('راجع الاختصاصات المختارة.');
    const data=load();
    const previous=role==='merchant'?'supplier':'merchant';
    if(oldPersona && oldPersona!==persona && roles.has(oldPersona,previous) && roles.has(persona,previous)){
      for(const sample of new Set(['',preset])){
        data[slot(persona,previous,sample)]=current(data,oldPersona,previous,sample);
      }
    }
    const row={...initial(role,''),approved:[...ids]};
    data[slot(persona,role)]=row;
    save(data);
    return row;
  }
  function change(persona,role,key,action) {
    const data=load(),row=current(data,persona,role);
    if(roles.resolve(persona)!==persona || !valid.has(key))throw Error('تعذّر التحقّق من الحساب أو الاختصاص.');
    const before=statuses.find(k=>row[k].includes(key));
    let after;
    if(action==='request' && (!before || before==='rejected'))after='pending';
    if(action==='prove' && before==='proof')after='pending';
    if(action==='proof' && before==='pending')after='proof';
    if(action==='approve' && before==='pending')after='approved';
    if(action==='reject' && ['pending','proof'].includes(before))after='rejected';
    if(action==='revoke' && before==='approved')after=null;
    if(after===undefined)throw Error('تغيّرت حالة هذا الاختصاص. راجع القائمة قبل المتابعة.');
    if(before)row[before]=row[before].filter(v=>v!==key);
    if(after)row[after].push(key);
    data[slot(persona,role)]=row;
    save(data);
    return row;
  }

  // Central part-type references. A seller's browse categories, brand and
  // country of manufacture never participate in wholesale eligibility.
  const partCategories={
    pads_f:['brakes'],pads_r:['brakes'],discs:['brakes'],shock:['suspension'],springs:['suspension'],
    mounts:['suspension'],arms:['suspension'],headlight:['lighting'],taillight:['lighting'],
    indicator:['lighting'],foglight:['lighting'],filter:['oils','filters'],air:['filters'],
    engine_oil:['oils'],exhaust:['engine'],compressor:['engine'],radiator:['engine'],
    hybatt:['electrical'],alt:['electrical'],seat_cover:['accessories'],dashcam:['accessories'],
    mirror:['accessories'],bumper:['accessories'],pads:['brakes'],plug:['engine'],
    axle:['suspension'],handle:['accessories']
  };
  const parent={filters:'engine'};
  const makeGroups={toyota:['japanese'],nissan:['japanese'],mitsubishi:['japanese'],honda:['japanese'],
    kia:['korean'],hyundai:['korean'],ford:['american'],chevrolet:['american'],
    mercedes:['german'],bmw:['german'],audi:['german'],volkswagen:['german']};
  function matches(assignments,type,makes){
    const groups=new Set();
    for(let category of partCategories[type] || []){
      while(category){groups.add(id(category));category=parent[category];}
    }
    for(const make of makes || [])for(const group of makeGroups[make] || [])groups.add(id(group));
    return assignments.every(set=>set.some(key=>groups.has(key)));
  }
  function access(persona) {
    const closed={allowed:false,error:true,match:()=>false};
    try {
      if(roles.resolve(persona)!==persona)return closed;
      const data=load(),actual=slot(persona,'merchant','');
      const assignments=[current(data,persona,'merchant').approved];
      if(preset && data[actual])assignments.push(current(data,persona,'merchant','').approved);
      const allowed=assignments.every(set=>set.length>0);
      return {allowed,error:false,version:JSON.stringify([persona,assignments]),match:(type,makes)=>allowed && matches(assignments,type,makes)};
    } catch {return closed;}
  }
  return Object.freeze({options,read,register,access,
    request:(persona,role,key)=>change(persona,role,key,'request'),
    approve:(persona,role,key)=>change(persona,role,key,'approve'),
    prove:(persona,role,key)=>change(persona,role,key,'prove'),
    review:change
  });
})();
