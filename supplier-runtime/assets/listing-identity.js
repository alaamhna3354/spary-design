'use strict';

// The local catalogue exposes identity and fitment only. Never import seller terms.
const listingIdentity = (() => {
  const categories = {
    brakes:'الفرامل', filters:'الفلاتر', body:'الهيكل الخارجي', electrical:'الكهرباء',
    engine:'المحرك والتبريد', suspension:'التعليق والمحاور', accessories:'الإكسسوارات'
  };
  const byName = {
    pads_f:'brakes', pads_r:'brakes', pads:'brakes', filter:'filters', air:'filters',
    mirror:'body', bumper:'body', handle:'body', shock:'suspension', axle:'suspension',
    headlight:'electrical', alt:'electrical', hybatt:'electrical', plug:'electrical',
    exhaust:'engine', radiator:'engine', compressor:'engine', engine_oil:'engine',
    dashcam:'accessories', seat_cover:'accessories'
  };
  const names = [...NAMES,
    {id:'pads',name:'طقم فحمات الفرامل',alt:['قماشات','فحمات','طقم فحمات','brake pads']},
    {id:'handle',name:'مقبض باب أمامي',alt:['مسكة باب','يد باب','door handle']},
    {id:'plug',name:'شمعة احتراق',alt:['بوجي','بواجي','spark plug']},
    {id:'air',name:'فلتر هواء',alt:['فلتر الهواء','فلتر هواء المحرك','فلتر الهواء للمحرك','منقي الهواء','air filter']},
    {id:'axle',name:'جلدة عمود المحور',alt:['جلدة محور']}
  ];
  const byId = id => names.find(n=>n.id===id);
  const category = id => categories[byName[id]] || '';
  const codes = s => partSearch.normalize(s).replace(/[\s\u2010-\u2015\u2212-]/g,'');
  const rangeOf = part => part.cars?.match(/\d{4}(?:–\d{4})?/)?.[0] || '';
  const key = v => [v.name.id,v.oem,v.brand,v.mk,v.md,v.years,v.variant].join('|');
  const reference = (id,oem,brand,mk='',md='',years='',variant='') => {
    const v = {name:byId(id),oem,brand,mk,md,years,variant,manual:false};
    return {...v,key:key(v)};
  };
  const fromPart = part => reference(part.n,part.oem || '',part.brand || '',part.mk || '',part.md || '',rangeOf(part));
  const catalog = [
    reference('air','AF-4020','MANN','toyota','corolla','2020'),
    reference('axle','AX-700','SKF'),
    reference('filter','OF-101','MANN','toyota','corolla','2018'),
    ...['Bosch','MANN'].map(brand=>reference('filter','0 450 100',brand,'hyundai','avante','2021')),
    ...['الباب الأيمن','الباب الأيسر'].map(side=>reference('handle','DH-210','TYC','hyundai','avante','2021',side)),
    ...['المحور الأمامي','المحور الخلفي'].map(axle=>reference('pads','BP-320','Brembo','honda','civic','2020',axle)),
    reference('plug','SP-108','DENSO','honda','civic','2020'),
    reference('pads_f','04465-0D180','','toyota','corolla','2015–2018'),
    ...L.filter(p=>byId(p.n)&&p.oem).map(fromPart)
  ];
  const versions = [...new Map(catalog.map(v=>[v.key,v])).values()];
  const manual = names.map(name=>({name,manual:true,key:'name|'+name.id,oem:'',brand:'',mk:'',md:'',years:'',variant:''}));
  const find = id => versions.find(v=>v.key===id) || manual.find(v=>v.key===id);
  const models = mk => MAKES.find(make=>make.id===mk)?.models || [];
  const vehicle = v => [MAKES.find(m=>m.id===v.mk)?.name,models(v.mk).find(m=>m.id===v.md)?.name,v.years].filter(Boolean).join(' ');
  const labels = name => [name.name,...name.alt || []].map(partSearch.normalize);
  function search(value, group='', manualOnly=false) {
    const q=partSearch.normalize(value), matches=partSearch.matcher(q);
    const inGroup=v=>!group || byName[v.name.id]===group;
    const sameCode=partSearch.isCode(q)?versions.filter(v=>codes(v.oem)===codes(q)):[];
    const code=partSearch.isCode(q);
    const refs=manualOnly && !code ? [] : (sameCode.length?sameCode:versions.filter(v=>matches(v.oem,[...labels(v.name),v.brand,v.variant]))).filter(inGroup);
    const named=manual.filter(v=>inGroup(v)&&(matches('',labels(v.name)) ||
      (manualOnly && code && refs.some(ref=>ref.name.id===v.name.id))));
    const exact=named.filter(v=>labels(v.name).includes(q));
    const near=(!named.length&&!refs.length&&!partSearch.isCode(q)) ? manual.filter(v=>inGroup(v)&&labels(v.name).some(label=>
      q.includes(label)||q.split(' ').some(word=>word.length>=3&&label.split(' ').includes(word)))):[];
    const direct=(!manualOnly&&sameCode.length===1&&refs.length===1) ? refs[0] :
      manualOnly&&sameCode.length===1&&named.length===1 ? named[0] : exact.length===1 ? exact[0] : null;
    return {refs,named,exact,near,direct};
  }
  return {names,byId,categories,category,models,vehicle,versions,manual,fromPart,find,search};
})();
