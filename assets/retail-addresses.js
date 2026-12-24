'use strict';

// Local preview only. The account owns saved addresses. Each checkout keeps
// an independent temporary selection. Never accept address data from a URL.
window.retailAddresses=(()=>{
  const query=new URLSearchParams(location.search);
  const persona=query.get('persona') || (query.get('account')==='dual'?'customer-merchant':'customer');
  const scenario=query.get('scenario')||'';
  let revoked=false;
  document.addEventListener('spary:rolechange',event=>{
    if(event.detail?.role!==persona || !event.detail?.capabilities?.includes('customer'))revoked=true;
  });
  const allowed=()=>!revoked && query.getAll('persona').length<=1 && !['guest','permission','unauthorized'].includes(query.get('state')) &&
    window.SparyRoleContext?.has(persona,'customer');
  const key='spary-retail-addresses-v1:'+persona+(window.SparyRoleContext?.namespace()||'');
  const demo=[
    {id:'home',label:'البيت',governorate:'عمّان',area:'الجبيهة',details:'بناية ١٢، الطابق الثالث، قرب دوّار الجامعة',location:false},
    {id:'work',label:'الشغل',governorate:'عمّان',area:'الشميساني',details:'شارع الأمير شاكر، مبنى ٧، مكتب ٢٠٤',location:true}
  ];
  const sample=()=>window.SparyRoleContext?.namespace()?[]:demo.map(row=>({...row}));
  function book() {
    if(!allowed())return {rows:[],choices:{}};
    const raw=sessionStorage.getItem(key);
    if(raw===null)return {rows:sample(),choices:{},fresh:true};
    const value=JSON.parse(raw);
    if(!Array.isArray(value?.rows) || !value.rows.every(row=>/^(home|work|address-\d+)$/.test(row?.id) &&
      ['label','governorate','area','details'].every(field=>typeof row[field]==='string' && row[field].trim()) && typeof row.location==='boolean'))
      throw Error('تعذّر فتح العناوين.');
    return value;
  }
  function store(rows,selection) {
    if(!allowed())throw Error('سجّل دخولك لحفظ العناوين.');
    const {choices}=book();
    if(selection!==undefined)choices[scenario]=selection;
    for(const [scope,id] of Object.entries(choices))if(id && !rows.some(row=>row.id===id))choices[scope]=null;
    sessionStorage.setItem(key,JSON.stringify({rows,choices}));
  }
  function selected() {
    const {rows,choices}=book();
    const id=Object.hasOwn(choices,scenario)?choices[scenario]:'home';
    return rows.find(row=>row.id===id) || null;
  }
  function clearChoice() {
    const {rows,choices}=book();
    if(!allowed() || !Object.hasOwn(choices,scenario))return;
    delete choices[scenario];
    sessionStorage.setItem(key,JSON.stringify({rows,choices}));
  }
  return {allowed,book,store,selected,clearChoice};
})();
