'use strict';

// A supplier listing and a reference part are distinct. These existing examples
// keep their original links, identities and seller-specific terms.
window.supplyMarket=(()=>{
  const samples = [
    { id: 'sup-1', supplierId: 'elite', category: 'brakes', supplier: 'مؤسسة النخبة للقطع', area: 'عمّان · ماركا', item: 'فحمات فرامل أمامية', fit: 'Toyota Corolla 2015–2018', oem: '04465-0D180', image: 'offer-placeholder.webp', min: 10, tiers: [[10, 18.2], [50, 16.8], [100, 15.5]], discount: 'خصم 8%', expiry: 'حتى 30 تشرين الثاني', bonus: [[10, 2], [50, 6]] },
    { id: 'sup-2', supplierId: 'wheel-depot', category: 'suspension', supplier: 'مستودع العجل', area: 'الزرقاء · المنطقة الحرة', item: 'مساعدات أمامية', fit: 'Kia Sportage 2016–2019', oem: '54650-D9000', image: 'offer-shock.webp', min: 6, tiers: [[6, 26]], pricing: 'single', discount: '', expiry: '' },
    { id: 'sup-3', supplierId: 'sham', category: 'lighting', supplier: 'الشام للتوريد', area: 'إربد · الحي الشرقي', item: 'مصباح أمامي يمين', fit: 'Hyundai Elantra 2011–2015', oem: '92102-3X000', image: 'offer-headlight.webp', min: 2, tiers: [[2, 338], [6, 325], [12, 309]], discount: 'خصم 5%', expiry: 'حتى 15 كانون الأول' },
    { id: 'sup-4', supplierId: 'elite', category: 'oils', supplier: 'مؤسسة النخبة للقطع', area: 'عمّان · ماركا', item: 'فلتر هواء المحرك', fit: 'Toyota Corolla 2015–2018', oem: '17801-0T020', min: 10, tiers: [[10, 9.8], [50, 9.1]], discount: '', expiry: '' },
    { id: 'sup-5', supplierId: 'wheel-depot', category: 'suspension', supplier: 'مستودع العجل', area: 'الزرقاء · المنطقة الحرة', item: 'يايات خلفية', fit: 'Kia Sportage 2016–2019', oem: '55350-D9000', min: 4, tiers: [[4, 31], [12, 28]], discount: 'خصم 4%', expiry: 'حتى 20 كانون الأول', bonus: [[8, 1], [20, 3]] },
    { id: 'sup-6', supplierId: 'sham', category: 'lighting', supplier: 'الشام للتوريد', area: 'إربد · الحي الشرقي', item: 'فانوس خلفي يسار', fit: 'Hyundai Elantra 2011–2015', oem: '92401-3X000', min: 2, tiers: [[2, 290], [6, 278]], discount: '', expiry: '' },
    { id: 'sup-7', supplierId: 'elite', category: 'suspension', supplier: 'مؤسسة النخبة للقطع', area: 'عمّان · ماركا', item: 'مقصات أمامية', fit: 'Toyota Corolla 2015–2018', oem: '48068-0D100', min: 5, tiers: [[5, 42], [20, 38.5]], discount: '', expiry: '' },
    { id: 'sup-8', supplierId: 'elite', category: 'lighting', supplier: 'مؤسسة النخبة للقطع', area: 'عمّان · ماركا', item: 'لمبة إشارة أمامية', fit: 'Toyota Corolla 2015–2018', oem: '81510-0D050', min: 5, tiers: [[5, 12.5], [25, 10.9]], discount: '', expiry: '' },
    { id: 'sup-9', supplierId: 'elite', category: 'brakes', supplier: 'مؤسسة النخبة للقطع', area: 'عمّان · ماركا', item: 'هوبات فرامل أمامية', fit: 'Toyota Corolla 2015–2018', oem: '43512-0D070', min: 5, tiers: [[5, 34], [20, 30.5]], discount: '', expiry: '' },
    { id: 'sup-10', supplierId: 'elite', category: 'oils', supplier: 'مؤسسة النخبة للقطع', area: 'عمّان · ماركا', item: 'فلتر زيت المحرك', fit: 'Toyota Corolla 2015–2018', oem: '90915-YZZD1', illustration: 'oil-filter', min: 10, tiers: [[10, 4.8], [50, 4.2]], discount: '', expiry: '', bonus: [[10, 2], [50, 5]] },
    { id: 'sup-11', supplierId: 'elite', category: 'suspension', supplier: 'مؤسسة النخبة للقطع', area: 'عمّان · ماركا', item: 'كراسي مساعدات', fit: 'Toyota Corolla 2015–2018', oem: '48609-02140', min: 5, tiers: [[5, 18], [20, 15.8]], discount: '', expiry: '' },
    { id: 'sup-12', supplierId: 'elite', category: 'lighting', supplier: 'مؤسسة النخبة للقطع', area: 'عمّان · ماركا', item: 'كشاف ضباب أمامي', fit: 'Toyota Corolla 2015–2018', oem: '81210-0D050', min: 5, tiers: [[5, 22], [25, 19.5]], discount: '', expiry: '' }
  ];
  const sellers = [
    { id: 'elite', name: 'مؤسسة النخبة للقطع', area: 'عمّان · ماركا', meta: 'قطع يابانية وكورية · توريد بالجملة', focus: 'فرامل وتعليق', image: 'offer-placeholder.webp' },
    { id: 'wheel-depot', name: 'مستودع العجل', area: 'الزرقاء · المنطقة الحرة', meta: 'تعليق وقطع كورية · توريد بالجملة', focus: 'مساعدات وتعليق', image: 'offer-shock.webp' },
    { id: 'sham', name: 'الشام للتوريد', area: 'إربد · الحي الشرقي', meta: 'إنارة وقطع خارجية · توريد بالجملة', focus: 'إنارة وهيكل', image: 'offer-headlight.webp' }
  ];
  const specs = {
    'sup-1': { brand: 'Toyota', model: 'Corolla', years: '2015–2018', manufacturer: 'Toyota Motor Corporation', authenticity: 'أصلي', condition: 'new', origin: 'اليابان', warranty: 'أسبوعين' },
    'sup-2': { brand: 'KYB', model: 'Sportage', years: '2016–2019', manufacturer: 'KYB Corporation', authenticity: 'تجاري', condition: 'new', origin: 'اليابان' },
    'sup-3': { brand: 'Mando', model: 'Elantra', years: '2011–2015', manufacturer: 'HL Mando', authenticity: 'نخب أول', condition: 'new', origin: 'كوريا', warranty: 'أسبوع' },
    'sup-4': { brand: 'Hyundai Mobis', model: 'Corolla', years: '2015–2018', manufacturer: 'Hyundai Mobis', authenticity: 'أصلي', condition: 'new', origin: 'كوريا' },
    'sup-5': { brand: 'KYB', model: 'Sportage', years: '2016–2019', manufacturer: 'مستودع العجل', authenticity: 'بلدي', condition: 'used', origin: 'الأردن', warranty: '3 أيام' },
    'sup-6': { brand: 'Depo', model: 'Elantra', years: '2011–2015', manufacturer: 'Depo Auto Parts', authenticity: 'تجاري', condition: 'new', origin: 'تايوان' },
    'sup-7': { brand: 'Mando', model: 'Corolla', years: '2015–2018', manufacturer: 'HL Mando', authenticity: 'نخب أول', condition: 'new', origin: 'كوريا' },
    'sup-8': { brand: 'TYC', model: 'Corolla', years: '2015–2018', manufacturer: 'TYC Brother', authenticity: 'تجاري', condition: 'new', origin: 'تايوان' },
    'sup-9': { brand: 'Toyota', model: 'Corolla', years: '2015–2018', manufacturer: 'Toyota Motor Corporation', authenticity: 'أصلي', condition: 'new', origin: 'اليابان' },
    'sup-10': { brand: 'Liqui Moly', model: 'Corolla', years: '2015–2018', manufacturer: 'Liqui Moly GmbH', authenticity: 'تجاري', condition: 'new', origin: 'ألمانيا' },
    'sup-11': { brand: 'Mando', model: 'Corolla', years: '2015–2018', manufacturer: 'HL Mando', authenticity: 'نخب أول', condition: 'new', origin: 'كوريا' },
    'sup-12': { brand: 'TYC', model: 'Corolla', years: '2015–2018', manufacturer: 'TYC Brother', authenticity: 'تجاري', condition: 'new', origin: 'تايوان' }
  };
  const wasla={id:'wasla',name:'شركة الوصلة لقطع الغيار بالجملة',area:'عمّان',image:'supplier-cover.webp',
    meta:'توريد للتجّار المقبولين',focus:'قطع غيار بالجملة'};
  const referencePairs={
    1001:['sup-1','04465-0D180'],1004:['sup-2','54650-D9000'],
    1006:['sup-3','92102-3X000'],1019:['sup-10','90915-YZZD1']
  };
  // Central part / vehicle references for the separate supplier examples.
  const identities={
    'sup-1':['pads_f','toyota'],'sup-2':['shock','kia'],'sup-3':['headlight','hyundai'],
    'sup-4':['air','toyota'],'sup-5':['springs','kia'],'sup-6':['taillight','hyundai'],
    'sup-7':['arms','toyota'],'sup-8':['indicator','toyota'],'sup-9':['discs','toyota'],
    'sup-10':['filter','toyota'],'sup-11':['mounts','toyota'],'sup-12':['foglight','toyota']
  };
  const groups={filters:'oils',body:'lighting',suspension:'suspension',brakes:'brakes',engine:'engine',
    accessories:'accessories',electrical:'electrical'};
  const defaults={filter:'oils',air:'oils',engine_oil:'oils',pads_f:'brakes',pads_r:'brakes',
    shock:'suspension',headlight:'lighting',hybatt:'electrical',radiator:'engine',seat_cover:'accessories'};
  const authenticity={original:'أصلي',agency:'وكالة',commercial:'تجاري',trader:'تجاري',aftermarket:'نخب أول',baladi:'بلدي',first:'نخب أول'};
  const exampleDays={'حتى 30 تشرين الثاني':'2026-11-30','حتى 15 كانون الأول':'2026-12-15','حتى 20 كانون الأول':'2026-12-20'};
  const eligible=()=>!!window.SparyShopping?.supplyEligible();
  const projections=new WeakMap();
  const longExample=new URLSearchParams(location.search).get('scenario')==='tiers';
  function withTerms(item,terms) {
    const pricingActive=!!terms.pricingActive && listingPricing.active(terms.pricingExpiry);
    const bonusActive=!!terms.bonusActive && listingPricing.active(terms.bonusExpiry);
    const legacyPricing=pricingActive && !!terms.legacyPricing;
    return {...item,min:terms.min,basePrice:terms.basePrice,catalogTiers:terms.catalogTiers,
      tiers:(legacyPricing?terms.legacyTiers:terms.catalogTiers).map(t=>[t.min,t.price]),
      bonus:bonusActive?terms.bonus.map(b=>[b.min,b.qty]):[],discount:pricingActive?terms.discount:0,
      legacyPricing,legacyTiers:legacyPricing?terms.legacyTiers:[],pricingActive,bonusActive,
      active:pricingActive || bonusActive,
      pricingExpiry:pricingActive?terms.pricingExpiry:'',bonusExpiry:bonusActive?terms.bonusExpiry:'',
      expiry:pricingActive?terms.pricingExpiry:bonusActive?terms.bonusExpiry:''};
  }
  function sample(item) {
    const end=exampleDays[item.expiry] || '';
    const terms={min:item.min,basePrice:item.tiers[0][1],catalogTiers:item.tiers.map(([min,price])=>({min,price})),
      pricingActive:!!item.discount,discount:Number(item.discount.match(/[0-9.]+/)?.[0] || 0),pricingExpiry:end,
      bonusActive:!!item.bonus?.length,bonus:(item.bonus || []).map(([min,qty])=>({min,qty})),bonusExpiry:end};
    return withTerms({...item,reference:item.id,categories:[item.category],
      imageSrc:item.image?'../../assets/'+item.image:'',illustration:item.illustration || (!item.image?item.id:'')},terms);
  }
  function catalog() {
    if (!eligible()) return {supplierProducts:[],supplierDirectory:[],supplierMarketAttributes:{}};
    const access=SparyShopping.specialtyAccess();
    const supplierProducts=samples.filter(item=>{
      const [type,make]=identities[item.id];
      return access.match(type,[make]);
    }).map(sample);
    const supplierMarketAttributes=Object.fromEntries(supplierProducts.map(item=>[item.id,specs[item.id]]));
    const own=window.supplierListings.market();
    for (const p of own) {
      const id='wasla-'+p.id;
      const link=referencePairs[p.id];
      const reference=link && p.oem===link[1]?link[0]:id;
      const category=groups[p.primary] || defaults[p.nameId] || 'accessories';
      const categories=[...new Set([category,...p.extra.map(k=>groups[k]).filter(Boolean)])];
      if (longExample && p.id===1019) {
        // This isolated demonstration never modifies the seller's listing.
        p.min=10;p.basePrice=4.8;p.discount=0;p.pricingActive=p.legacyPricing=false;
        p.catalogTiers=Array.from({length:20},(_,i)=>({min:(i+1)*10,price:(480-i*5)/100}));
        p.bonus=p.catalogTiers.map(({min},i)=>({min,qty:i+1}));
        p.bonusActive=true;p.bonusExpiry='';
      }
      supplierProducts.push(withTerms({id,reference,supplierId:wasla.id,supplier:wasla.name,area:wasla.area,
        category,categories,item:p.name,fit:p.fit,oem:p.oem,variant:p.variant,image:p.image,imageSrc:p.imageSrc,illustration:p.illustration},p));
      supplierMarketAttributes[id]={brand:p.brand || '',manufacturer:p.manufacturer || '',origin:p.origin || '',
        condition:p.condition,authenticity:authenticity[p.originality] || '',warranty:p.warranty || '',
        maker:p.maker,model:p.model || '',variant:p.variant,years:p.fit?.match(/\d{4}(?:–\d{4})?/)?.[0] || ''};
    }
    const supplierDirectory=[...sellers,wasla].filter(s=>supplierProducts.some(item=>item.supplierId===s.id));
    const result=structuredClone({supplierProducts,supplierDirectory,supplierMarketAttributes});
    result.supplierProducts.forEach(item=>projections.set(item,access.version));
    return result;
  }
  function canQuote(item){
    const access=window.SparyShopping?.specialtyAccess();
    if(!access?.allowed || !item)return false;
    if(projections.get(item)===access.version)return true;
    return catalog().supplierProducts.some(row=>row.id===item.id && row.supplierId===item.supplierId);
  }
  function termsFor(item) {
    return {min:item.min,basePrice:item.basePrice,catalogTiers:item.catalogTiers,
      pricingActive:item.pricingActive && listingPricing.active(item.pricingExpiry),discount:item.discount,
      bonusActive:item.bonusActive && listingPricing.active(item.bonusExpiry),bonus:item.bonus.map(([min,qty])=>({min,qty})),
      legacyPricing:item.legacyPricing,legacyTiers:item.legacyTiers,pricingExpiry:item.pricingExpiry,bonusExpiry:item.bonusExpiry};
  }
  function quote(item,paid) {
    if (!canQuote(item)) return {ok:false};
    const terms=termsFor(item), q=listingPricing.quote(terms,paid);
    const original=terms.catalogTiers.findLast(t=>t.min<=q.paid)?.price || item.basePrice;
    const boundaries=[...item.tiers.map(t=>t[0]),...(terms.bonusActive?item.bonus.map(b=>b[0]):[])];
    const at=boundaries.filter(n=>n>q.paid).sort((a,b)=>a-b)[0];
    const next=at?{...listingPricing.quote(terms,at),min:at}:null;
    const saving=q.ok?Math.max(0,Math.round(original*1000)*q.paid-Math.round(q.total*1000))/1000:0;
    return {...q,original,saving,next,discount:terms.pricingActive?terms.discount:0};
  }
  function compare(item,paid) {
    const list=catalog().supplierProducts;
    const current=list.find(p=>p.id===item?.id && p.supplierId===item.supplierId);
    if (!current) return [];
    const matching=list.filter(p=>p.reference===current.reference);
    return matching.length>1 ? matching.map(item=>({item,quote:quote(item,paid)})) : [];
  }
  function cartLine(live,qty) {
    if(!canQuote(live))return null;
    const id=live.supplierId==='wasla'?1000000+Number(live.id.slice(6)):1000+Number(live.id.slice(4));
    const product={id,title:live.item,cars:live.fit,brand:'جملة',pic:live.image,illustration:live.illustration};
    return {id,listingId:live.id,product,qty,min:live.min,tiers:live.tiers,terms:termsFor(live),oem:live.oem,variant:live.variant};
  }
  function add(item,paid) {
    if (!eligible()) throw Error('افتح سوق التوريد من حساب تاجر مقبول.');
    const live=catalog().supplierProducts.find(p=>p.id===item?.id && p.supplierId===item.supplierId);
    if (!live || JSON.stringify(termsFor(live))!==JSON.stringify(termsFor(item)))
      throw Error('تغيّر الصنف أو العرض. حدّث الصفحة وراجع السعر قبل الإضافة.');
    const requested=quote(live,paid);
    if (!requested.ok) throw Error('أدخل عددًا صحيحًا لا يقل عن '+live.min+' وحدات.');
    const group={id:live.supplierId,name:live.supplier,area:live.area};
    const updated=SparyShopping.addSupply(group,cartLine(live,requested.paid));
    return {ok:true,quote:quote(live,updated.qty)};
  }
  return {eligible,catalog,quote,compare,add,cartLine};
})();
