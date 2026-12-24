'use strict';

window.businessSpace=(()=>{
  function profile(person,role){
    try{
      const k='spary-business-profile:'+person+':'+SparyRoleContext.namespace()+':'+role;
      return JSON.parse(sessionStorage.getItem(k))||{};
    }catch{return {};}
  }
  function entry(person,role){
    try{
      if(!SparyRoleContext.has(person,role) || SparyRoleContext.resolve(person)!==person)return '';
      const state=SparySpecialties.read(person,role);
      const note=state.proof.length?'مطلوب إثبات':state.pending.length?'قيد المراجعة · '+state.pending.length:
        state.approved.length?'معتمدة · '+state.approved.length:'طلب إضافة';
      return `<button class="ba-space-entry" type="button" data-action="specialties" data-context="${role}"><b>اختصاصاتي</b><span>${note} ‹</span></button>`;
    }catch{return '';}
  }
  function open(person,role){
    if(!SparyRoleContext.has(person,role) || SparyRoleContext.resolve(person)!==person)return;
    const prefix=role==='merchant'?'MER-01-merchant':'SUP-01-supplier';
    const target=new URL('pages/'+prefix+'-application/index.html',root);
    const p=new URLSearchParams(location.search);
    target.search=new URLSearchParams({state:'specialties',persona:person,role,mode:role,from:role+'-space'});
    if(p.has('specialty') || p.get('state')==='no-specialty')target.searchParams.set('specialty',p.get('state')==='no-specialty'?'none':p.get('specialty'));
    if(p.getAll('scenario').length===1 && p.get('scenario')==='active')target.searchParams.set('scenario','active');
    if(p.get('embedded')==='1' || p.get('frame')==='1' || parent!==window)target.searchParams.set('embedded','1');
    location.assign(target);
  }
  const root=new URL('../',document.currentScript.src);
  return Object.freeze({profile,entry,open});
})();
